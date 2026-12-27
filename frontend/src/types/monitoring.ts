export type InfusionState =
  | 'Starting'
  | 'Normal'
  | 'Abnormal'
  | 'Stopped'
  | 'Near Empty'
  | 'Completed';

export type OxygenStatus = 'Normal' | 'Alarm' | 'Fault' | 'Low SpO2';

export type BpStatus = 'Normal' | 'Outside Limits' | 'Device Error';

export type OverallBedStatus =
  | 'Review routine'
  | 'Attention'
  | 'IV attention'
  | 'Clinical review';

export type AlertSeverity = 'warning' | 'critical';
export type AlertState = 'active' | 'acknowledged' | 'resolved';
export type ModuleName = 'DripSense' | 'OxygenSense' | 'BPSense';
export type StaffRole = 'nurse' | 'physician' | 'biomed';

export interface DripReading {
  opticalRateMlMin: number;
  loadCellRateMlMin: number;
  remainingVolumeMl: number;
  bagCapacityMl: number;
  fusionVerified: boolean;
  fusionDeltaMlMin: number;
  state: InfusionState;
  batteryPct: number;
  signalRssiDbm: number;
}

export interface OxygenReading {
  flowLMin: number | null;
  spo2Pct: number | null;
  equipmentAlert: boolean;
  note: string;
  status: OxygenStatus;
}

export interface BpReading {
  systolicMmHg: number;
  diastolicMmHg: number;
  pulseBpm: number;
  deviceError: boolean;
  status: BpStatus;
}

export interface ClinicianThresholds {
  minFlowRateMlMin: number;
  maxFlowRateMlMin: number;
  nearEmptyVolumeMl: number;
  fusionToleranceMlMin: number;
  minSpo2Pct: number;
  maxSystolicMmHg: number;
  minSystolicMmHg: number;
  maxDiastolicMmHg: number;
  maxPulseBpm: number;
}

export interface TelemetryPoint {
  timestamp: string;
  flowRateMlMin: number;
  remainingVolumeMl: number;
  spo2Pct: number | null;
  systolicMmHg: number;
  diastolicMmHg: number;
  pulseBpm: number;
}

export interface BedRecord {
  id: string;
  bedLabel: string;
  patientLabel: string;
  ward: string;
  drip: DripReading;
  oxygen: OxygenReading;
  bp: BpReading;
  thresholds: ClinicianThresholds;
  overallStatus: OverallBedStatus;
  lastUpdated: string;
  history: TelemetryPoint[];
}

export interface AlertRecord {
  id: string;
  bedId: string;
  bedLabel: string;
  patientLabel: string;
  module: ModuleName;
  severity: AlertSeverity;
  state: AlertState;
  message: string;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  note?: string;
}

export interface WardSummary {
  totalBeds: number;
  clinicalReviewCount: number;
  attentionCount: number;
  routineCount: number;
  activeAlerts: number;
  acknowledgedAlerts: number;
}

export interface WardSnapshot {
  simulatorEnabled: boolean;
  beds: BedRecord[];
  alerts: AlertRecord[];
  summary: WardSummary;
}

export interface PilotRequestRecord {
  id: string;
  facilityName: string;
  contactName: string;
  roleTitle: string;
  email: string;
  department: string;
  bedCount: number;
  modulesInterested: ModuleName[];
  notes: string;
  status: 'received' | 'scheduled';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: StaffRole;
  actorName: string;
  action: string;
  target: string;
  details: string;
}

export type SimulationPreset =
  | 'occlusion'
  | 'near-empty'
  | 'fusion-fault'
  | 'low-spo2'
  | 'o2-alarm'
  | 'high-bp'
  | 'refill-bag'
  | 'normalize';
