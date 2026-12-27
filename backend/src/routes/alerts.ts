import { Request, Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { ActorInfo, MonitoringService } from '../services/monitoringService.js';
import { StaffRole } from '../types/monitoring.js';

function getActor(req: Request): ActorInfo {
  const roleHeader = req.header('x-staff-role');
  const nameHeader = req.header('x-staff-name');
  const role: StaffRole =
    roleHeader === 'physician' || roleHeader === 'biomed' ? roleHeader : 'nurse';
  const defaultNames: Record<StaffRole, string> = {
    nurse: 'Duty Nurse Station',
    physician: 'Attending Physician',
    biomed: 'Biomedical Engineer',
  };
  return {
    role,
    name: nameHeader?.trim() || defaultNames[role],
  };
}

const alertNoteSchema = z.object({
  note: z.string().trim().max(240).optional(),
});

export function createAlertsRouter(monitoringService: MonitoringService): Router {
  const router = Router();

  router.get('/alerts', (_req, res) => {
    const snapshot = monitoringService.getSnapshot();
    res.json({ alerts: snapshot.alerts, summary: snapshot.summary });
  });

  router.post(
    '/alerts/:id/acknowledge',
    validateBody(alertNoteSchema),
    async (req, res) => {
      const updated = await monitoringService.acknowledgeAlert(
        String(req.params.id),
        getActor(req),
        req.body.note
      );
      res.json(updated);
    }
  );

  router.post(
    '/alerts/:id/resolve',
    validateBody(alertNoteSchema),
    async (req, res) => {
      const updated = await monitoringService.resolveAlert(
        String(req.params.id),
        getActor(req),
        req.body.note
      );
      res.json(updated);
    }
  );

  return router;
}
