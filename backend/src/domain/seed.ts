import { PersistedDatabase, BedRecord, ClinicianThresholds, TelemetryPoint } from '../types/monitoring.js';
import {
  classifyBpSense,
  classifyDripSense,
  classifyOxygenSense,
  evaluateOverallBedStatus,
} from './classifier.js';

export const DEFAULT_THRESHOLDS: ClinicianThresholds = {
  minFlowRateMlMin: 1.5,
  maxFlowRateMlMin: 4.5,
  nearEmptyVolumeMl: 60,
  fusionToleranceMlMin: 0.45,
  minSpo2Pct: 94,
  maxSystolicMmHg: 140,
  minSystolicMmHg: 90,
  maxDiastolicMmHg: 90,
  maxPulseBpm: 100,
};

function buildHistory(
  baseFlow: number,
  baseVol: number,
  baseSpo2: number | null,
  baseSys: number,
  baseDia: number,
  basePulse: number,
  nowMs: number
): TelemetryPoint[] {
  const points: TelemetryPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const ts = new Date(nowMs - i * 5 * 60_000).toISOString();
    const jitter = ((i % 3) - 1) * 0.1;
    points.push({
      timestamp: ts,
      flowRateMlMin: Number(Math.max(0.2, baseFlow + jitter).toFixed(2)),
      remainingVolumeMl: Math.min(500, Math.round(baseVol + i * Math.max(0.5, baseFlow) * 2)),
      spo2Pct: baseSpo2 !== null ? Math.min(100, Math.max(85, baseSpo2 + (i % 2 === 0 ? 0 : 1))) : null,
      systolicMmHg: baseSys + ((i % 4) - 1) * 2,
      diastolicMmHg: baseDia + ((i % 3) - 1),
      pulseBpm: basePulse + ((i % 3) - 1) * 2,
    });
  }
  return points;
}

function makeSeedBed(params: {
  id: string;
  bedLabel: string;
  patientLabel: string;
  ward: string;
  opticalRateMlMin: number;
  loadCellRateMlMin: number;
  remainingVolumeMl: number;
  bagCapacityMl: number;
  batteryPct: number;
  signalRssiDbm: number;
  flowLMin: number | null;
  spo2Pct: number | null;
  equipmentAlert: boolean;
  oxygenNote: string;
  systolicMmHg: number;
  diastolicMmHg: number;
  pulseBpm: number;
  nowMs: number;
}): BedRecord {
  const thresholds = { ...DEFAULT_THRESHOLDS };
  const drip = classifyDripSense(
    {
      opticalRateMlMin: params.opticalRateMlMin,
      loadCellRateMlMin: params.loadCellRateMlMin,
      remainingVolumeMl: params.remainingVolumeMl,
      bagCapacityMl: params.bagCapacityMl,
      batteryPct: params.batteryPct,
      signalRssiDbm: params.signalRssiDbm,
    },
    thresholds
  );
  const oxygen = classifyOxygenSense(
    {
      flowLMin: params.flowLMin,
      spo2Pct: params.spo2Pct,
      equipmentAlert: params.equipmentAlert,
      note: params.oxygenNote,
    },
    thresholds
  );
  const bp = classifyBpSense(
    {
      systolicMmHg: params.systolicMmHg,
      diastolicMmHg: params.diastolicMmHg,
      pulseBpm: params.pulseBpm,
      deviceError: false,
    },
    thresholds
  );
  const overallStatus = evaluateOverallBedStatus(drip, oxygen, bp);

  return {
    id: params.id,
    bedLabel: params.bedLabel,
    patientLabel: params.patientLabel,
    ward: params.ward,
    drip,
    oxygen,
    bp,
    thresholds,
    overallStatus,
    lastUpdated: new Date(params.nowMs).toISOString(),
    history: buildHistory(
      params.opticalRateMlMin,
      params.remainingVolumeMl,
      params.spo2Pct,
      params.systolicMmHg,
      params.diastolicMmHg,
      params.pulseBpm,
      params.nowMs
    ),
  };
}

export function createSeedDatabase(nowMs = Date.now()): PersistedDatabase {
  // Mirrors the illustrative four-bed prototype table in SmartSense In short.pdf (Page 4).
  const beds: BedRecord[] = [
    makeSeedBed({
      id: 'bed-01',
      bedLabel: 'Bed 01',
      patientLabel: 'Patient A',
      ward: 'General Medical Ward',
      opticalRateMlMin: 2.8,
      loadCellRateMlMin: 2.75,
      remainingVolumeMl: 340,
      bagCapacityMl: 500,
      batteryPct: 92,
      signalRssiDbm: -54,
      flowLMin: 2.0,
      spo2Pct: 98,
      equipmentAlert: false,
      oxygenNote: 'Available / Normal (Flow: 2 L/min)',
      systolicMmHg: 120,
      diastolicMmHg: 80,
      pulseBpm: 72,
      nowMs,
    }),
    makeSeedBed({
      id: 'bed-02',
      bedLabel: 'Bed 02',
      patientLabel: 'Patient B',
      ward: 'General Medical Ward',
      opticalRateMlMin: 1.2,
      loadCellRateMlMin: 1.18,
      remainingVolumeMl: 280,
      bagCapacityMl: 500,
      batteryPct: 84,
      signalRssiDbm: -61,
      flowLMin: 1.5,
      spo2Pct: 95,
      equipmentAlert: true,
      oxygenNote: 'Equipment alert (Check O2 supply)',
      systolicMmHg: 135,
      diastolicMmHg: 85,
      pulseBpm: 84,
      nowMs,
    }),
    makeSeedBed({
      id: 'bed-03',
      bedLabel: 'Bed 03',
      patientLabel: 'Patient C',
      ward: 'Emergency Observation',
      opticalRateMlMin: 2.4,
      loadCellRateMlMin: 2.38,
      remainingVolumeMl: 50,
      bagCapacityMl: 500,
      batteryPct: 78,
      signalRssiDbm: -58,
      flowLMin: 2.0,
      spo2Pct: 96,
      equipmentAlert: false,
      oxygenNote: 'SpO2 96% (Normal range)',
      systolicMmHg: 118,
      diastolicMmHg: 78,
      pulseBpm: 68,
      nowMs,
    }),
    makeSeedBed({
      id: 'bed-04',
      bedLabel: 'Bed 04',
      patientLabel: 'Patient D',
      ward: 'ICU Step-Down',
      opticalRateMlMin: 2.6,
      loadCellRateMlMin: 2.58,
      remainingVolumeMl: 410,
      bagCapacityMl: 500,
      batteryPct: 89,
      signalRssiDbm: -52,
      flowLMin: 3.0,
      spo2Pct: 91,
      equipmentAlert: false,
      oxygenNote: 'SpO2 91% (Below normal)',
      systolicMmHg: 150,
      diastolicMmHg: 95,
      pulseBpm: 96,
      nowMs,
    }),
  ];

  return {
    simulatorEnabled: false,
    beds,
    alerts: [
      {
        id: 'alert-seed-02-o2',
        bedId: 'bed-02',
        bedLabel: 'Bed 02',
        patientLabel: 'Patient B',
        module: 'OxygenSense',
        severity: 'warning',
        state: 'active',
        message: 'Equipment alert (Check O2 supply) and low IV flow (1.2 ml/min)',
        createdAt: new Date(nowMs - 4 * 60_000).toISOString(),
      },
      {
        id: 'alert-seed-03-iv',
        bedId: 'bed-03',
        bedLabel: 'Bed 03',
        patientLabel: 'Patient C',
        module: 'DripSense',
        severity: 'warning',
        state: 'active',
        message: 'Saline bag near empty: 50 ml remaining on Bed 03',
        createdAt: new Date(nowMs - 3 * 60_000).toISOString(),
      },
      {
        id: 'alert-seed-04-spo2',
        bedId: 'bed-04',
        bedLabel: 'Bed 04',
        patientLabel: 'Patient D',
        module: 'OxygenSense',
        severity: 'critical',
        state: 'active',
        message: 'SpO2 91% below clinician threshold (94%)',
        createdAt: new Date(nowMs - 2 * 60_000).toISOString(),
      },
      {
        id: 'alert-seed-04-bp',
        bedId: 'bed-04',
        bedLabel: 'Bed 04',
        patientLabel: 'Patient D',
        module: 'BPSense',
        severity: 'critical',
        state: 'active',
        message: 'BP 150/95 mmHg exceeds configured limits (140/90 mmHg)',
        createdAt: new Date(nowMs - 90_000).toISOString(),
      },
    ],
    pilotRequests: [],
    auditLog: [
      {
        id: 'audit-seed-1',
        timestamp: new Date(nowMs - 10 * 60_000).toISOString(),
        actorRole: 'biomed',
        actorName: 'Biomedical Station',
        action: 'SYSTEM_SEEDED',
        target: 'Ward Console',
        details: 'Initialized 4 illustrative concept beds matching SmartSense prototype specification.',
      },
    ],
  };
}
