import { randomUUID } from 'node:crypto';
import { JsonStore } from '../storage/store.js';
import { ModuleName, PilotRequestRecord } from '../types/monitoring.js';

export interface CreatePilotRequestInput {
  facilityName: string;
  contactName: string;
  roleTitle: string;
  email: string;
  department: string;
  bedCount: number;
  modulesInterested: ModuleName[];
  notes?: string;
}

export class PilotService {
  constructor(private readonly store: JsonStore) {}

  listRequests(): PilotRequestRecord[] {
    return this.store.getSnapshot().pilotRequests;
  }

  async createRequest(input: CreatePilotRequestInput): Promise<PilotRequestRecord> {
    return this.store.mutate((db) => {
      const record: PilotRequestRecord = {
        id: `pilot-${randomUUID().slice(0, 8)}`,
        facilityName: input.facilityName.trim(),
        contactName: input.contactName.trim(),
        roleTitle: input.roleTitle.trim(),
        email: input.email.trim().toLowerCase(),
        department: input.department.trim(),
        bedCount: input.bedCount,
        modulesInterested: input.modulesInterested,
        notes: (input.notes ?? '').trim(),
        status: 'received',
        createdAt: new Date().toISOString(),
      };

      db.pilotRequests.unshift(record);
      db.auditLog.unshift({
        id: `audit-${randomUUID().slice(0, 8)}`,
        timestamp: record.createdAt,
        actorRole: 'nurse',
        actorName: record.contactName,
        action: 'PILOT_REQUEST_SUBMITTED',
        target: record.facilityName,
        details: `Requested ${record.modulesInterested.join(', ')} pilot evaluation for ${record.bedCount} beds (${record.department}).`,
      });
      return structuredClone(record);
    });
  }
}
