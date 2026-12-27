import {
  BpStatus,
  InfusionState,
  OverallBedStatus,
  OxygenStatus,
  StaffRole,
} from '@/types/monitoring';

export type StatusTone = 'normal' | 'attention' | 'critical';

export function getOverallStatusTone(status: OverallBedStatus): StatusTone {
  switch (status) {
    case 'Clinical review':
      return 'critical';
    case 'Attention':
    case 'IV attention':
      return 'attention';
    case 'Review routine':
      return 'normal';
  }
}

export function getDripTone(state: InfusionState): StatusTone {
  switch (state) {
    case 'Stopped':
    case 'Completed':
      return 'critical';
    case 'Near Empty':
    case 'Abnormal':
      return 'attention';
    case 'Starting':
    case 'Normal':
      return 'normal';
  }
}

export function getOxygenTone(status: OxygenStatus): StatusTone {
  switch (status) {
    case 'Low SpO2':
      return 'critical';
    case 'Alarm':
    case 'Fault':
      return 'attention';
    case 'Normal':
      return 'normal';
  }
}

export function getBpTone(status: BpStatus): StatusTone {
  switch (status) {
    case 'Outside Limits':
      return 'critical';
    case 'Device Error':
      return 'attention';
    case 'Normal':
      return 'normal';
  }
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getRoleLabel(role: StaffRole): string {
  switch (role) {
    case 'nurse':
      return 'Nurse Station';
    case 'physician':
      return 'Attending Physician';
    case 'biomed':
      return 'Biomedical Admin';
  }
}
