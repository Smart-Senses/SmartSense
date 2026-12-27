import {
  AlertRecord,
  AuditLogEntry,
  BedRecord,
  ClinicianThresholds,
  ModuleName,
  PilotRequestRecord,
  SimulationPreset,
  StaffRole,
  WardSnapshot,
} from '@/types/monitoring';

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return 'http://localhost:4000';
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { role?: StaffRole } = {}
): Promise<T> {
  const { role, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (role) {
    mergedHeaders.set('x-staff-role', role);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...rest,
    headers: mergedHeaders,
    cache: 'no-store',
  });

  const isJson = response.headers
    .get('content-type')
    ?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      (payload && (payload.message || payload.error)) ||
      `Request failed with status ${response.status}`;
    const fieldErrors = payload?.details?.fieldErrors as
      | Record<string, string[]>
      | undefined;
    throw new ApiError(message, response.status, fieldErrors);
  }

  return payload as T;
}

export async function fetchHealth(): Promise<{
  status: string;
  bedCount: number;
  activeAlerts: number;
  simulatorEnabled: boolean;
}> {
  return apiFetch('/api/health');
}

export async function fetchWardSnapshot(): Promise<WardSnapshot> {
  return apiFetch('/api/beds');
}

export async function createBed(
  input: {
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
  },
  role: StaffRole
): Promise<BedRecord> {
  return apiFetch('/api/beds', {
    method: 'POST',
    body: JSON.stringify(input),
    role,
  });
}

export async function updateBedThresholds(
  bedId: string,
  thresholds: Partial<ClinicianThresholds>,
  role: StaffRole
): Promise<BedRecord> {
  return apiFetch(`/api/beds/${encodeURIComponent(bedId)}/thresholds`, {
    method: 'PATCH',
    body: JSON.stringify(thresholds),
    role,
  });
}

export async function simulateBedEvent(
  bedId: string,
  preset: SimulationPreset,
  role: StaffRole
): Promise<BedRecord> {
  return apiFetch(`/api/beds/${encodeURIComponent(bedId)}/simulate`, {
    method: 'POST',
    body: JSON.stringify({ preset }),
    role,
  });
}

export async function acknowledgeAlert(
  alertId: string,
  note: string,
  role: StaffRole
): Promise<AlertRecord> {
  return apiFetch(`/api/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
    method: 'POST',
    body: JSON.stringify({ note: note || undefined }),
    role,
  });
}

export async function resolveAlert(
  alertId: string,
  note: string,
  role: StaffRole
): Promise<AlertRecord> {
  return apiFetch(`/api/alerts/${encodeURIComponent(alertId)}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ note: note || undefined }),
    role,
  });
}

export async function toggleSimulator(
  enabled: boolean,
  role: StaffRole
): Promise<{ simulatorEnabled: boolean }> {
  return apiFetch('/api/simulator/toggle', {
    method: 'POST',
    body: JSON.stringify({ enabled }),
    role,
  });
}

export async function stepSimulator(role: StaffRole): Promise<WardSnapshot> {
  return apiFetch('/api/simulator/step', {
    method: 'POST',
    role,
  });
}

export async function resetWardDemo(role: StaffRole): Promise<WardSnapshot> {
  return apiFetch('/api/ward/reset', {
    method: 'POST',
    role,
  });
}

export async function submitPilotRequest(input: {
  facilityName: string;
  contactName: string;
  roleTitle: string;
  email: string;
  department: string;
  bedCount: number;
  modulesInterested: ModuleName[];
  notes?: string;
}): Promise<PilotRequestRecord> {
  return apiFetch('/api/pilot-requests', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchPilotRequests(): Promise<{
  requests: PilotRequestRecord[];
}> {
  return apiFetch('/api/pilot-requests');
}

export async function fetchAuditLog(
  limit = 40
): Promise<{ entries: AuditLogEntry[] }> {
  return apiFetch(`/api/audit?limit=${limit}`);
}

export function getTelemetryStreamUrl(): string {
  return `${getApiBaseUrl()}/api/telemetry/stream`;
}

export function getCsvExportUrl(): string {
  return `${getApiBaseUrl()}/api/export/telemetry.csv`;
}
