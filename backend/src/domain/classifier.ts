import {
  BpReading,
  BpStatus,
  ClinicianThresholds,
  DripReading,
  InfusionState,
  OverallBedStatus,
  OxygenReading,
  OxygenStatus,
} from '../types/monitoring.js';

export function classifyDripSense(
  input: Pick<
    DripReading,
    'opticalRateMlMin' | 'loadCellRateMlMin' | 'remainingVolumeMl' | 'bagCapacityMl' | 'batteryPct' | 'signalRssiDbm'
  >,
  thresholds: ClinicianThresholds,
  isStarting = false
): DripReading {
  const opticalRate = Number(Math.max(0, input.opticalRateMlMin).toFixed(2));
  const loadRate = Number(Math.max(0, input.loadCellRateMlMin).toFixed(2));
  const remaining = Math.round(Math.max(0, Math.min(input.bagCapacityMl, input.remainingVolumeMl)));
  const fusionDelta = Number(Math.abs(opticalRate - loadRate).toFixed(2));
  const fusionVerified = fusionDelta <= thresholds.fusionToleranceMlMin;

  let state: InfusionState;
  if (remaining <= 5) {
    state = 'Completed';
  } else if (remaining <= thresholds.nearEmptyVolumeMl) {
    state = 'Near Empty';
  } else if (opticalRate < 0.2 && loadRate < 0.2) {
    state = 'Stopped';
  } else if (
    !fusionVerified ||
    opticalRate < thresholds.minFlowRateMlMin ||
    opticalRate > thresholds.maxFlowRateMlMin
  ) {
    state = 'Abnormal';
  } else if (isStarting) {
    state = 'Starting';
  } else {
    state = 'Normal';
  }

  return {
    opticalRateMlMin: opticalRate,
    loadCellRateMlMin: loadRate,
    remainingVolumeMl: remaining,
    bagCapacityMl: input.bagCapacityMl,
    fusionVerified,
    fusionDeltaMlMin: fusionDelta,
    state,
    batteryPct: Math.max(0, Math.min(100, Math.round(input.batteryPct))),
    signalRssiDbm: Math.round(input.signalRssiDbm),
  };
}

export function classifyOxygenSense(
  input: Pick<OxygenReading, 'flowLMin' | 'spo2Pct' | 'equipmentAlert' | 'note'>,
  thresholds: ClinicianThresholds
): OxygenReading {
  let status: OxygenStatus = 'Normal';
  if (input.equipmentAlert) {
    status = 'Alarm';
  } else if (input.spo2Pct !== null && input.spo2Pct < thresholds.minSpo2Pct) {
    status = 'Low SpO2';
  } else if (input.flowLMin !== null && input.flowLMin <= 0) {
    status = 'Fault';
  }

  return {
    flowLMin: input.flowLMin !== null ? Number(input.flowLMin.toFixed(1)) : null,
    spo2Pct: input.spo2Pct !== null ? Math.round(input.spo2Pct) : null,
    equipmentAlert: input.equipmentAlert,
    note: input.note,
    status,
  };
}

export function classifyBpSense(
  input: Pick<BpReading, 'systolicMmHg' | 'diastolicMmHg' | 'pulseBpm' | 'deviceError'>,
  thresholds: ClinicianThresholds
): BpReading {
  const sys = Math.round(input.systolicMmHg);
  const dia = Math.round(input.diastolicMmHg);
  const pulse = Math.round(input.pulseBpm);

  let status: BpStatus = 'Normal';
  if (input.deviceError) {
    status = 'Device Error';
  } else if (
    sys > thresholds.maxSystolicMmHg ||
    sys < thresholds.minSystolicMmHg ||
    dia > thresholds.maxDiastolicMmHg ||
    pulse > thresholds.maxPulseBpm
  ) {
    status = 'Outside Limits';
  }

  return {
    systolicMmHg: sys,
    diastolicMmHg: dia,
    pulseBpm: pulse,
    deviceError: input.deviceError,
    status,
  };
}

export function evaluateOverallBedStatus(
  drip: DripReading,
  oxygen: OxygenReading,
  bp: BpReading
): OverallBedStatus {
  const hasClinicalReview =
    oxygen.status === 'Low SpO2' ||
    bp.status === 'Outside Limits' ||
    bp.status === 'Device Error' ||
    drip.state === 'Stopped' ||
    drip.state === 'Completed';

  if (hasClinicalReview) {
    return 'Clinical review';
  }

  if (drip.state === 'Near Empty') {
    return 'IV attention';
  }

  if (
    drip.state === 'Abnormal' ||
    oxygen.status === 'Alarm' ||
    oxygen.status === 'Fault'
  ) {
    return 'Attention';
  }

  return 'Review routine';
}
