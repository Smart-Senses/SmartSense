import { randomUUID } from 'node:crypto';
import {
  classifyBpSense,
  classifyDripSense,
  classifyOxygenSense,
  evaluateOverallBedStatus,
} from '../domain/classifier.js';
import { DEFAULT_THRESHOLDS, createSeedDatabase } from '../domain/seed.js';
import { HttpError } from '../middleware/errorHandler.js';
import { JsonStore } from '../storage/store.js';
import {
  AlertRecord,
  AlertSeverity,
  AuditLogEntry,
  BedRecord,
  ClinicianThresholds,
  ModuleName,
  StaffRole,
} from '../types/monitoring.js';
import { StreamBus } from './streamBus.js';

export type SimulationPreset =
  | 'occlusion'
  | 'near-empty'
  | 'fusion-fault'
  | 'low-spo2'
  | 'o2-alarm'
  | 'high-bp'
  | 'refill-bag'
  | 'normalize';

export interface ActorInfo {
  role: StaffRole;
  name: string;
}

export interface CreateBedInput {
  bedLabel: string;
  patientLabel: string;
  ward: string;
  opticalRateMlMin?: number;
  remainingVolumeMl?: number;
  bagCapacityMl?: number;
  flowLMin?: number | null;
  spo2Pct?: number | null;
  systolicMmHg?: number;
  diastolicMmHg?: number;
  pulseBpm?: number;
}

export interface TelemetryPatchInput {
  opticalRateMlMin?: number;
  loadCellRateMlMin?: number;
  remainingVolumeMl?: number;
  flowLMin?: number | null;
  spo2Pct?: number | null;
  equipmentAlert?: boolean;
  oxygenNote?: string;
  systolicMmHg?: number;
  diastolicMmHg?: number;
  pulseBpm?: number;
  deviceError?: boolean;
  isStarting?: boolean;
}

function appendAudit(
  auditLog: AuditLogEntry[],
  actor: ActorInfo,
  action: string,
  target: string,
  details: string
): void {
  auditLog.unshift({
    id: `audit-${randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    actorRole: actor.role,
    actorName: actor.name,
    action,
    target,
    details,
  });
  if (auditLog.length > 120) {
    auditLog.length = 120;
  }
}

function syncBedAlerts(alerts: AlertRecord[], bed: BedRecord): void {
  const now = new Date().toISOString();
  const expected: Array<{
    module: ModuleName;
    severity: AlertSeverity;
    message: string;
  }> = [];

  if (bed.drip.state === 'Near Empty') {
    expected.push({
      module: 'DripSense',
      severity: 'warning',
      message: `Saline bag near empty: ${bed.drip.remainingVolumeMl} ml remaining on ${bed.bedLabel}`,
    });
  } else if (bed.drip.state === 'Completed') {
    expected.push({
      module: 'DripSense',
      severity: 'critical',
      message: `Infusion completed (${bed.drip.remainingVolumeMl} ml remaining) — replace or clamp line`,
    });
  } else if (bed.drip.state === 'Stopped') {
    expected.push({
      module: 'DripSense',
      severity: 'critical',
      message: `IV flow stopped (${bed.drip.opticalRateMlMin} ml/min) — check line occlusion`,
    });
  } else if (bed.drip.state === 'Abnormal') {
    const reason = !bed.drip.fusionVerified
      ? `Sensor fusion mismatch (Optical ${bed.drip.opticalRateMlMin} vs Load cell ${bed.drip.loadCellRateMlMin} ml/min)`
      : `IV flow ${bed.drip.opticalRateMlMin} ml/min outside limits (${bed.thresholds.minFlowRateMlMin}-${bed.thresholds.maxFlowRateMlMin})`;
    expected.push({
      module: 'DripSense',
      severity: 'warning',
      message: reason,
    });
  }

  if (bed.oxygen.status === 'Low SpO2') {
    expected.push({
      module: 'OxygenSense',
      severity: 'critical',
      message: `SpO2 ${bed.oxygen.spo2Pct}% below clinician threshold (${bed.thresholds.minSpo2Pct}%)`,
    });
  } else if (bed.oxygen.status === 'Alarm' || bed.oxygen.status === 'Fault') {
    expected.push({
      module: 'OxygenSense',
      severity: 'warning',
      message: bed.oxygen.note || 'Oxygen equipment alarm triggered',
    });
  }

  if (bed.bp.status === 'Device Error') {
    expected.push({
      module: 'BPSense',
      severity: 'warning',
      message: 'BP cuff or monitor interface reported device error',
    });
  } else if (bed.bp.status === 'Outside Limits') {
    expected.push({
      module: 'BPSense',
      severity: 'critical',
      message: `BP ${bed.bp.systolicMmHg}/${bed.bp.diastolicMmHg} mmHg (Pulse ${bed.bp.pulseBpm} bpm) outside limits`,
    });
  }

  const expectedByModule = new Map(expected.map((item) => [item.module, item]));

  for (const existing of alerts) {
    if (existing.bedId !== bed.id || existing.state === 'resolved') {
      continue;
    }
    const stillActive = expectedByModule.get(existing.module);
    if (!stillActive) {
      existing.state = 'resolved';
      existing.resolvedAt = now;
    } else {
      existing.severity = stillActive.severity;
      existing.message = stillActive.message;
    }
  }

  for (const item of expected) {
    const hasOpen = alerts.some(
      (a) =>
        a.bedId === bed.id &&
        a.module === item.module &&
        a.state !== 'resolved'
    );
    if (!hasOpen) {
      alerts.unshift({
        id: `alert-${randomUUID().slice(0, 8)}`,
        bedId: bed.id,
        bedLabel: bed.bedLabel,
        patientLabel: bed.patientLabel,
        module: item.module,
        severity: item.severity,
        state: 'active',
        message: item.message,
        createdAt: now,
      });
    }
  }

  if (alerts.length > 150) {
    alerts.length = 150;
  }
}

export class MonitoringService {
  constructor(
    private readonly store: JsonStore,
    private readonly streamBus: StreamBus
  ) {}

  getSnapshot() {
    const state = this.store.getSnapshot();
    const activeAlerts = state.alerts.filter((a) => a.state === 'active').length;
    const acknowledgedAlerts = state.alerts.filter(
      (a) => a.state === 'acknowledged'
    ).length;

    return {
      simulatorEnabled: state.simulatorEnabled,
      beds: state.beds,
      alerts: state.alerts,
      summary: {
        totalBeds: state.beds.length,
        clinicalReviewCount: state.beds.filter(
          (b) => b.overallStatus === 'Clinical review'
        ).length,
        attentionCount: state.beds.filter(
          (b) =>
            b.overallStatus === 'Attention' ||
            b.overallStatus === 'IV attention'
        ).length,
        routineCount: state.beds.filter(
          (b) => b.overallStatus === 'Review routine'
        ).length,
        activeAlerts,
        acknowledgedAlerts,
      },
    };
  }

  getBedById(bedId: string): BedRecord {
    const bed = this.store.getSnapshot().beds.find((b) => b.id === bedId);
    if (!bed) {
      throw new HttpError(404, `Bed "${bedId}" was not found.`);
    }
    return bed;
  }

  getAuditLog(limit = 50): AuditLogEntry[] {
    return this.store.getSnapshot().auditLog.slice(0, limit);
  }

  async createBed(input: CreateBedInput, actor: ActorInfo): Promise<BedRecord> {
    const created = await this.store.mutate((db) => {
      const idBase = input.bedLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const uniqueId = db.beds.some((b) => b.id === idBase)
        ? `${idBase}-${randomUUID().slice(0, 4)}`
        : idBase || `bed-${randomUUID().slice(0, 6)}`;

      const now = new Date().toISOString();
      const thresholds = { ...DEFAULT_THRESHOLDS };
      const flow = input.opticalRateMlMin ?? 2.4;
      const capacity = input.bagCapacityMl ?? 500;
      const remaining = Math.min(capacity, input.remainingVolumeMl ?? capacity);

      const drip = classifyDripSense(
        {
          opticalRateMlMin: flow,
          loadCellRateMlMin: flow,
          remainingVolumeMl: remaining,
          bagCapacityMl: capacity,
          batteryPct: 96,
          signalRssiDbm: -53,
        },
        thresholds,
        true
      );
      const oxygen = classifyOxygenSense(
        {
          flowLMin: input.flowLMin ?? 2.0,
          spo2Pct: input.spo2Pct ?? 97,
          equipmentAlert: false,
          note: `SpO2 ${input.spo2Pct ?? 97}% (Normal range)`,
        },
        thresholds
      );
      const bp = classifyBpSense(
        {
          systolicMmHg: input.systolicMmHg ?? 122,
          diastolicMmHg: input.diastolicMmHg ?? 80,
          pulseBpm: input.pulseBpm ?? 74,
          deviceError: false,
        },
        thresholds
      );
      const overallStatus = evaluateOverallBedStatus(drip, oxygen, bp);

      const newBed: BedRecord = {
        id: uniqueId,
        bedLabel: input.bedLabel,
        patientLabel: input.patientLabel,
        ward: input.ward,
        drip,
        oxygen,
        bp,
        thresholds,
        overallStatus,
        lastUpdated: now,
        history: [
          {
            timestamp: now,
            flowRateMlMin: drip.opticalRateMlMin,
            remainingVolumeMl: drip.remainingVolumeMl,
            spo2Pct: oxygen.spo2Pct,
            systolicMmHg: bp.systolicMmHg,
            diastolicMmHg: bp.diastolicMmHg,
            pulseBpm: bp.pulseBpm,
          },
        ],
      };

      db.beds.push(newBed);
      syncBedAlerts(db.alerts, newBed);
      appendAudit(
        db.auditLog,
        actor,
        'BED_REGISTERED',
        newBed.bedLabel,
        `Registered ${newBed.patientLabel} in ${newBed.ward}`
      );
      return structuredClone(newBed);
    });

    this.streamBus.publish('ward:update', this.getSnapshot());
    return created;
  }

  async updateThresholds(
    bedId: string,
    patch: Partial<ClinicianThresholds>,
    actor: ActorInfo
  ): Promise<BedRecord> {
    const updated = await this.store.mutate((db) => {
      const bed = db.beds.find((b) => b.id === bedId);
      if (!bed) {
        throw new HttpError(404, `Bed "${bedId}" was not found.`);
      }

      const nextThresholds: ClinicianThresholds = {
        ...bed.thresholds,
        ...patch,
      };
      if (nextThresholds.minFlowRateMlMin >= nextThresholds.maxFlowRateMlMin) {
        throw new HttpError(
          400,
          'Minimum IV flow rate must be less than maximum flow rate.'
        );
      }
      if (nextThresholds.minSystolicMmHg >= nextThresholds.maxSystolicMmHg) {
        throw new HttpError(
          400,
          'Minimum systolic limit must be less than maximum systolic limit.'
        );
      }

      bed.thresholds = nextThresholds;
      bed.drip = classifyDripSense(bed.drip, nextThresholds);
      bed.oxygen = classifyOxygenSense(bed.oxygen, nextThresholds);
      bed.bp = classifyBpSense(bed.bp, nextThresholds);
      bed.overallStatus = evaluateOverallBedStatus(bed.drip, bed.oxygen, bed.bp);
      bed.lastUpdated = new Date().toISOString();

      syncBedAlerts(db.alerts, bed);
      appendAudit(
        db.auditLog,
        actor,
        'THRESHOLDS_UPDATED',
        bed.bedLabel,
        `Updated thresholds (SpO2 >= ${nextThresholds.minSpo2Pct}%, Max BP ${nextThresholds.maxSystolicMmHg}/${nextThresholds.maxDiastolicMmHg}, IV ${nextThresholds.minFlowRateMlMin}-${nextThresholds.maxFlowRateMlMin} ml/min)`
      );

      return structuredClone(bed);
    });

    this.streamBus.publish('ward:update', this.getSnapshot());
    return updated;
  }

  async ingestTelemetry(
    bedId: string,
    patch: TelemetryPatchInput,
    actor?: ActorInfo,
    auditLabel?: string
  ): Promise<BedRecord> {
    const updated = await this.store.mutate((db) => {
      const bed = db.beds.find((b) => b.id === bedId);
      if (!bed) {
        throw new HttpError(404, `Bed "${bedId}" was not found.`);
      }

      const nextDrip = classifyDripSense(
        {
          opticalRateMlMin: patch.opticalRateMlMin ?? bed.drip.opticalRateMlMin,
          loadCellRateMlMin:
            patch.loadCellRateMlMin ??
            patch.opticalRateMlMin ??
            bed.drip.loadCellRateMlMin,
          remainingVolumeMl:
            patch.remainingVolumeMl ?? bed.drip.remainingVolumeMl,
          bagCapacityMl: bed.drip.bagCapacityMl,
          batteryPct: bed.drip.batteryPct,
          signalRssiDbm: bed.drip.signalRssiDbm,
        },
        bed.thresholds,
        patch.isStarting ?? false
      );

      const nextOxygen = classifyOxygenSense(
        {
          flowLMin:
            patch.flowLMin !== undefined ? patch.flowLMin : bed.oxygen.flowLMin,
          spo2Pct:
            patch.spo2Pct !== undefined ? patch.spo2Pct : bed.oxygen.spo2Pct,
          equipmentAlert: patch.equipmentAlert ?? bed.oxygen.equipmentAlert,
          note: patch.oxygenNote ?? bed.oxygen.note,
        },
        bed.thresholds
      );

      const nextBp = classifyBpSense(
        {
          systolicMmHg: patch.systolicMmHg ?? bed.bp.systolicMmHg,
          diastolicMmHg: patch.diastolicMmHg ?? bed.bp.diastolicMmHg,
          pulseBpm: patch.pulseBpm ?? bed.bp.pulseBpm,
          deviceError: patch.deviceError ?? bed.bp.deviceError,
        },
        bed.thresholds
      );

      const now = new Date().toISOString();
      bed.drip = nextDrip;
      bed.oxygen = nextOxygen;
      bed.bp = nextBp;
      bed.overallStatus = evaluateOverallBedStatus(nextDrip, nextOxygen, nextBp);
      bed.lastUpdated = now;
      bed.history.push({
        timestamp: now,
        flowRateMlMin: nextDrip.opticalRateMlMin,
        remainingVolumeMl: nextDrip.remainingVolumeMl,
        spo2Pct: nextOxygen.spo2Pct,
        systolicMmHg: nextBp.systolicMmHg,
        diastolicMmHg: nextBp.diastolicMmHg,
        pulseBpm: nextBp.pulseBpm,
      });
      if (bed.history.length > 40) {
        bed.history.shift();
      }

      syncBedAlerts(db.alerts, bed);

      if (actor && auditLabel) {
        appendAudit(db.auditLog, actor, 'TELEMETRY_EVENT', bed.bedLabel, auditLabel);
      }

      return structuredClone(bed);
    });

    this.streamBus.publish('ward:update', this.getSnapshot());
    return updated;
  }

  async simulatePreset(
    bedId: string,
    preset: SimulationPreset,
    actor: ActorInfo
  ): Promise<BedRecord> {
    const patches: Record<
      SimulationPreset,
      { patch: TelemetryPatchInput; label: string }
    > = {
      occlusion: {
        patch: { opticalRateMlMin: 0.05, loadCellRateMlMin: 0.04 },
        label: 'Simulated IV line occlusion / stopped infusion',
      },
      'near-empty': {
        patch: { remainingVolumeMl: 45, opticalRateMlMin: 2.3, loadCellRateMlMin: 2.28 },
        label: 'Simulated near-empty saline bag (45 ml remaining)',
      },
      'fusion-fault': {
        patch: { opticalRateMlMin: 3.1, loadCellRateMlMin: 0.6 },
        label: 'Simulated optical vs load-cell sensor fusion mismatch',
      },
      'low-spo2': {
        patch: {
          spo2Pct: 89,
          equipmentAlert: false,
          oxygenNote: 'SpO2 89% (Below normal)',
        },
        label: 'Simulated SpO2 drop to 89%',
      },
      'o2-alarm': {
        patch: {
          equipmentAlert: true,
          oxygenNote: 'Equipment alert (Check O2 supply)',
        },
        label: 'Simulated OxygenSense concentrator supply alarm',
      },
      'high-bp': {
        patch: {
          systolicMmHg: 158,
          diastolicMmHg: 98,
          pulseBpm: 104,
          deviceError: false,
        },
        label: 'Simulated hypertensive reading (158/98 mmHg, 104 bpm)',
      },
      'refill-bag': {
        patch: {
          remainingVolumeMl: 500,
          opticalRateMlMin: 2.6,
          loadCellRateMlMin: 2.58,
          isStarting: true,
        },
        label: 'Replaced saline bag (500 ml) and started infusion',
      },
      normalize: {
        patch: {
          opticalRateMlMin: 2.6,
          loadCellRateMlMin: 2.58,
          remainingVolumeMl: 360,
          flowLMin: 2.0,
          spo2Pct: 97,
          equipmentAlert: false,
          oxygenNote: 'Available / Normal (Flow: 2 L/min)',
          systolicMmHg: 122,
          diastolicMmHg: 78,
          pulseBpm: 72,
          deviceError: false,
        },
        label: 'Normalized all bedside module readings to routine baseline',
      },
    };

    const selected = patches[preset];
    return this.ingestTelemetry(bedId, selected.patch, actor, selected.label);
  }

  async acknowledgeAlert(
    alertId: string,
    actor: ActorInfo,
    note?: string
  ): Promise<AlertRecord> {
    const alert = await this.store.mutate((db) => {
      const target = db.alerts.find((a) => a.id === alertId);
      if (!target) {
        throw new HttpError(404, `Alert "${alertId}" was not found.`);
      }
      target.state = 'acknowledged';
      target.acknowledgedAt = new Date().toISOString();
      target.acknowledgedBy = actor.name;
      if (note?.trim()) {
        target.note = note.trim();
      }
      appendAudit(
        db.auditLog,
        actor,
        'ALERT_ACKNOWLEDGED',
        `${target.bedLabel} (${target.module})`,
        target.note ? `Acknowledged: ${target.note}` : `Acknowledged: ${target.message}`
      );
      return structuredClone(target);
    });

    this.streamBus.publish('ward:update', this.getSnapshot());
    return alert;
  }

  async resolveAlert(
    alertId: string,
    actor: ActorInfo,
    note?: string
  ): Promise<AlertRecord> {
    const alert = await this.store.mutate((db) => {
      const target = db.alerts.find((a) => a.id === alertId);
      if (!target) {
        throw new HttpError(404, `Alert "${alertId}" was not found.`);
      }
      target.state = 'resolved';
      target.resolvedAt = new Date().toISOString();
      if (!target.acknowledgedBy) {
        target.acknowledgedBy = actor.name;
        target.acknowledgedAt = target.resolvedAt;
      }
      if (note?.trim()) {
        target.note = note.trim();
      }
      appendAudit(
        db.auditLog,
        actor,
        'ALERT_RESOLVED',
        `${target.bedLabel} (${target.module})`,
        target.note ? `Resolved: ${target.note}` : `Resolved: ${target.message}`
      );
      return structuredClone(target);
    });

    this.streamBus.publish('ward:update', this.getSnapshot());
    return alert;
  }

  async setSimulatorEnabled(
    enabled: boolean,
    actor: ActorInfo
  ): Promise<{ simulatorEnabled: boolean }> {
    await this.store.mutate((db) => {
      db.simulatorEnabled = enabled;
      appendAudit(
        db.auditLog,
        actor,
        enabled ? 'SIMULATOR_STARTED' : 'SIMULATOR_PAUSED',
        'Telemetry Stream',
        enabled
          ? 'Started periodic live ward telemetry simulation ticks.'
          : 'Paused live ward telemetry simulation ticks.'
      );
    });
    this.streamBus.publish('simulator:state', { simulatorEnabled: enabled });
    this.streamBus.publish('ward:update', this.getSnapshot());
    return { simulatorEnabled: enabled };
  }

  async runSimulationTick(): Promise<void> {
    const state = this.store.getState();
    if (!state.simulatorEnabled) {
      return;
    }

    await this.store.mutate((db) => {
      const now = new Date().toISOString();
      for (const bed of db.beds) {
        if (bed.drip.state === 'Stopped' || bed.drip.state === 'Completed') {
          continue;
        }
        const flowJitter = (Math.random() - 0.5) * 0.16;
        const nextOptical = Math.max(0.2, bed.drip.opticalRateMlMin + flowJitter);
        const nextLoad = bed.drip.fusionVerified
          ? Math.max(0.2, nextOptical + (Math.random() - 0.5) * 0.08)
          : bed.drip.loadCellRateMlMin;

        // Advance volume smoothly by ~0.5 min equivalent per tick so change is visible live
        const volumeStep = Math.max(1, Math.round(nextLoad * 0.8));
        const nextVol = Math.max(0, bed.drip.remainingVolumeMl - volumeStep);

        const spo2Delta = Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const nextSpo2 =
          bed.oxygen.spo2Pct !== null
            ? Math.min(100, Math.max(84, bed.oxygen.spo2Pct + spo2Delta))
            : null;

        const sysDelta = Math.round((Math.random() - 0.5) * 2);
        const pulseDelta = Math.round((Math.random() - 0.5) * 2);

        bed.drip = classifyDripSense(
          {
            ...bed.drip,
            opticalRateMlMin: nextOptical,
            loadCellRateMlMin: nextLoad,
            remainingVolumeMl: nextVol,
          },
          bed.thresholds
        );
        bed.oxygen = classifyOxygenSense(
          {
            ...bed.oxygen,
            spo2Pct: nextSpo2,
          },
          bed.thresholds
        );
        bed.bp = classifyBpSense(
          {
            ...bed.bp,
            systolicMmHg: Math.max(85, Math.min(190, bed.bp.systolicMmHg + sysDelta)),
            pulseBpm: Math.max(48, Math.min(135, bed.bp.pulseBpm + pulseDelta)),
          },
          bed.thresholds
        );
        bed.overallStatus = evaluateOverallBedStatus(bed.drip, bed.oxygen, bed.bp);
        bed.lastUpdated = now;
        bed.history.push({
          timestamp: now,
          flowRateMlMin: bed.drip.opticalRateMlMin,
          remainingVolumeMl: bed.drip.remainingVolumeMl,
          spo2Pct: bed.oxygen.spo2Pct,
          systolicMmHg: bed.bp.systolicMmHg,
          diastolicMmHg: bed.bp.diastolicMmHg,
          pulseBpm: bed.bp.pulseBpm,
        });
        if (bed.history.length > 40) {
          bed.history.shift();
        }
        syncBedAlerts(db.alerts, bed);
      }
    });

    this.streamBus.publish('ward:update', this.getSnapshot());
  }

  async resetDemoData(actor: ActorInfo) {
    await this.store.mutate((db) => {
      const seeded = createSeedDatabase();
      db.simulatorEnabled = seeded.simulatorEnabled;
      db.beds = seeded.beds;
      db.alerts = seeded.alerts;
      appendAudit(
        db.auditLog,
        actor,
        'WARD_RESET',
        'All Beds',
        'Reset ward beds and alerts to baseline concept values (pilot requests and audit trail preserved).'
      );
    });
    const snapshot = this.getSnapshot();
    this.streamBus.publish('ward:update', snapshot);
    return snapshot;
  }

  exportTelemetryCsv(): string {
    const state = this.store.getSnapshot();
    const header = [
      'Bed',
      'Patient',
      'Ward',
      'Timestamp',
      'IV_Flow_ml_min',
      'IV_Remaining_ml',
      'IV_State',
      'SpO2_Pct',
      'O2_Flow_L_min',
      'O2_Status',
      'BP_Systolic_mmHg',
      'BP_Diastolic_mmHg',
      'Pulse_bpm',
      'Overall_Status',
    ];

    const escapeCsv = (val: string | number | null): string => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const rows: string[] = [header.join(',')];
    for (const bed of state.beds) {
      for (const point of bed.history) {
        rows.push(
          [
            bed.bedLabel,
            bed.patientLabel,
            bed.ward,
            point.timestamp,
            point.flowRateMlMin,
            point.remainingVolumeMl,
            bed.drip.state,
            point.spo2Pct,
            bed.oxygen.flowLMin,
            bed.oxygen.status,
            point.systolicMmHg,
            point.diastolicMmHg,
            point.pulseBpm,
            bed.overallStatus,
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
    }

    return rows.join('\n');
  }
}
