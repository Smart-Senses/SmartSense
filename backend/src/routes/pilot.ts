import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { PilotService } from '../services/pilotService.js';

const pilotRequestSchema = z.object({
  facilityName: z.string().trim().min(2, 'Enter hospital or clinic name').max(120),
  contactName: z.string().trim().min(2, 'Enter contact person name').max(80),
  roleTitle: z.string().trim().min(2, 'Enter clinical or procurement role').max(80),
  email: z.string().trim().email('Enter a valid work email address').max(120),
  department: z.string().trim().min(2, 'Select or enter department').max(80),
  bedCount: z.number().int().min(1, 'At least 1 bed required').max(2000),
  modulesInterested: z
    .array(z.enum(['DripSense', 'OxygenSense', 'BPSense']))
    .min(1, 'Select at least one SmartSense module'),
  notes: z.string().trim().max(500).optional(),
});

export function createPilotRouter(pilotService: PilotService): Router {
  const router = Router();

  router.get('/pilot-requests', (_req, res) => {
    res.json({ requests: pilotService.listRequests() });
  });

  router.post(
    '/pilot-requests',
    validateBody(pilotRequestSchema),
    async (req, res) => {
      const record = await pilotService.createRequest(req.body);
      res.status(201).json(record);
    }
  );

  return router;
}
