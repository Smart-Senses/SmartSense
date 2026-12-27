import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { AddressInfo } from 'node:net';
import { createApp } from '../app.js';
import { classifyDripSense } from '../domain/classifier.js';
import { DEFAULT_THRESHOLDS } from '../domain/seed.js';

describe('SmartSense Backend API & Sensor Fusion Classifier', () => {
  let tmpDir = '';
  let baseUrl = '';
  let server: ReturnType<Awaited<ReturnType<typeof createApp>>['app']['listen']>;

  before(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'smartsense-test-'));
    const dataFile = path.join(tmpDir, 'db.json');
    const ctx = await createApp({
      port: 0,
      nodeEnv: 'test',
      corsOrigins: ['*'],
      dataFile,
      simulationIntervalMs: 60000,
    });
    server = ctx.app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('classifies DripSense sensor fusion mismatch as Abnormal', () => {
    const res = classifyDripSense(
      {
        opticalRateMlMin: 3.1,
        loadCellRateMlMin: 0.6,
        remainingVolumeMl: 320,
        bagCapacityMl: 500,
        batteryPct: 90,
        signalRssiDbm: -55,
      },
      DEFAULT_THRESHOLDS
    );
    assert.equal(res.fusionVerified, false);
    assert.equal(res.state, 'Abnormal');
  });

  it('returns health check and initial 4 concept beds', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string; bedCount: number };
    assert.equal(health.status, 'ok');
    assert.equal(health.bedCount, 4);

    const bedsRes = await fetch(`${baseUrl}/api/beds`);
    assert.equal(bedsRes.status, 200);
    const snapshot = (await bedsRes.json()) as {
      beds: Array<{ id: string; overallStatus: string }>;
      alerts: Array<{ id: string; state: string }>;
    };
    assert.equal(snapshot.beds.length, 4);
    assert.equal(snapshot.beds[0].overallStatus, 'Review routine');
    assert.equal(snapshot.beds[3].overallStatus, 'Clinical review');
  });

  it('simulates fusion fault, updates thresholds, acknowledges alerts, and resets cleanly', async () => {
    // 1. Simulate fusion fault on Bed 01
    const simRes = await fetch(`${baseUrl}/api/beds/bed-01/simulate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-staff-role': 'biomed',
      },
      body: JSON.stringify({ preset: 'fusion-fault' }),
    });
    assert.equal(simRes.status, 200);
    const bed01 = (await simRes.json()) as {
      drip: { fusionVerified: boolean; state: string };
      overallStatus: string;
    };
    assert.equal(bed01.drip.fusionVerified, false);
    assert.equal(bed01.drip.state, 'Abnormal');
    assert.equal(bed01.overallStatus, 'Attention');

    // 2. Acknowledge newly generated alert
    const alertsRes = await fetch(`${baseUrl}/api/alerts`);
    const alertsPayload = (await alertsRes.json()) as {
      alerts: Array<{ id: string; bedId: string; state: string }>;
    };
    const bed01Alert = alertsPayload.alerts.find(
      (a) => a.bedId === 'bed-01' && a.state === 'active'
    );
    assert.ok(bed01Alert, 'Expected active alert for bed-01');

    const ackRes = await fetch(
      `${baseUrl}/api/alerts/${bed01Alert.id}/acknowledge`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': 'nurse' },
        body: JSON.stringify({ note: 'Checked tubing alignment' }),
      }
    );
    assert.equal(ackRes.status, 200);
    const acked = (await ackRes.json()) as { state: string; note: string };
    assert.equal(acked.state, 'acknowledged');
    assert.equal(acked.note, 'Checked tubing alignment');

    // 3. Create new bed and validate threshold update
    const createRes = await fetch(`${baseUrl}/api/beds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bedLabel: 'Bed 05',
        patientLabel: 'Patient E',
        ward: 'Surgical Recovery',
        spo2Pct: 93,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: string; overallStatus: string };
    assert.equal(created.overallStatus, 'Clinical review');

    const threshRes = await fetch(`${baseUrl}/api/beds/${created.id}/thresholds`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-staff-role': 'physician',
      },
      body: JSON.stringify({ minSpo2Pct: 91 }),
    });
    assert.equal(threshRes.status, 200);
    const updatedThresh = (await threshRes.json()) as { overallStatus: string };
    assert.equal(updatedThresh.overallStatus, 'Review routine');

    // 4. Pilot request submission + CSV export
    const pilotRes = await fetch(`${baseUrl}/api/pilot-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        facilityName: 'Patna Medical College Hospital',
        contactName: 'Dr. Anand Verma',
        roleTitle: 'ICU Director',
        email: 'anand.verma@pmch.example',
        department: 'Medical ICU',
        bedCount: 24,
        modulesInterested: ['DripSense', 'OxygenSense'],
        notes: 'Interested in 2-week ward pilot.',
      }),
    });
    assert.equal(pilotRes.status, 201);

    const csvRes = await fetch(`${baseUrl}/api/export/telemetry.csv`);
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('Bed 01,Patient A'));

    // 5. Reset back to seed (preserves pilot requests & audit trail)
    const resetRes = await fetch(`${baseUrl}/api/ward/reset`, { method: 'POST' });
    assert.equal(resetRes.status, 200);
    const afterReset = (await resetRes.json()) as {
      beds: Array<{ id: string }>;
    };
    assert.equal(afterReset.beds.length, 4);

    const pilotsAfterResetRes = await fetch(`${baseUrl}/api/pilot-requests`);
    const pilotsAfterReset = (await pilotsAfterResetRes.json()) as {
      requests: Array<{ facilityName: string }>;
    };
    assert.equal(pilotsAfterReset.requests.length, 1);
    assert.equal(
      pilotsAfterReset.requests[0].facilityName,
      'Patna Medical College Hospital'
    );

    const auditAfterResetRes = await fetch(`${baseUrl}/api/audit`);
    const auditAfterReset = (await auditAfterResetRes.json()) as {
      entries: Array<{ action: string }>;
    };
    assert.ok(
      auditAfterReset.entries.some((e) => e.action === 'WARD_RESET')
    );
    assert.ok(
      auditAfterReset.entries.some((e) => e.action === 'PILOT_REQUEST_SUBMITTED')
    );
  });
});
