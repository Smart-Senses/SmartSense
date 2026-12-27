import { Request, Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import {
  ActorInfo,
  MonitoringService,
  SimulationPreset,
} from '../services/monitoringService.js';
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

const createBedSchema = z.object({
  bedLabel: z.string().trim().min(2).max(40),
  patientLabel: z.string().trim().min(2).max(60),
  ward: z.string().trim().min(2).max(60),
  opticalRateMlMin: z.number().min(0).max(20).optional(),
  remainingVolumeMl: z.number().min(0).max(2000).optional(),
  bagCapacityMl: z.number().min(100).max(2000).optional(),
  flowLMin: z.number().min(0).max(15).nullable().optional(),
  spo2Pct: z.number().min(50).max(100).nullable().optional(),
  systolicMmHg: z.number().min(60).max(250).optional(),
  diastolicMmHg: z.number().min(30).max(160).optional(),
  pulseBpm: z.number().min(30).max(220).optional(),
});

const thresholdsSchema = z
  .object({
    minFlowRateMlMin: z.number().min(0.1).max(15).optional(),
    maxFlowRateMlMin: z.number().min(0.5).max(25).optional(),
    nearEmptyVolumeMl: z.number().min(10).max(300).optional(),
    fusionToleranceMlMin: z.number().min(0.1).max(3).optional(),
    minSpo2Pct: z.number().min(75).max(99).optional(),
    maxSystolicMmHg: z.number().min(100).max(220).optional(),
    minSystolicMmHg: z.number().min(60).max(130).optional(),
    maxDiastolicMmHg: z.number().min(60).max(140).optional(),
    maxPulseBpm: z.number().min(70).max(180).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one threshold field to update.',
  });

const telemetryPatchSchema = z.object({
  opticalRateMlMin: z.number().min(0).max(20).optional(),
  loadCellRateMlMin: z.number().min(0).max(20).optional(),
  remainingVolumeMl: z.number().min(0).max(2000).optional(),
  flowLMin: z.number().min(0).max(15).nullable().optional(),
  spo2Pct: z.number().min(50).max(100).nullable().optional(),
  equipmentAlert: z.boolean().optional(),
  oxygenNote: z.string().trim().max(120).optional(),
  systolicMmHg: z.number().min(50).max(260).optional(),
  diastolicMmHg: z.number().min(30).max(160).optional(),
  pulseBpm: z.number().min(25).max(230).optional(),
  deviceError: z.boolean().optional(),
  isStarting: z.boolean().optional(),
});

const simulatePresetSchema = z.object({
  preset: z.enum([
    'occlusion',
    'near-empty',
    'fusion-fault',
    'low-spo2',
    'o2-alarm',
    'high-bp',
    'refill-bag',
    'normalize',
  ]),
});

export function createBedsRouter(monitoringService: MonitoringService): Router {
  const router = Router();

  router.get('/beds', (_req, res) => {
    res.json(monitoringService.getSnapshot());
  });

  router.get('/beds/:id', (req, res) => {
    res.json(monitoringService.getBedById(String(req.params.id)));
  });

  router.post('/beds', validateBody(createBedSchema), async (req, res) => {
    const bed = await monitoringService.createBed(req.body, getActor(req));
    res.status(201).json(bed);
  });

  router.patch(
    '/beds/:id/thresholds',
    validateBody(thresholdsSchema),
    async (req, res) => {
      const updated = await monitoringService.updateThresholds(
        String(req.params.id),
        req.body,
        getActor(req)
      );
      res.json(updated);
    }
  );

  router.post(
    '/beds/:id/telemetry',
    validateBody(telemetryPatchSchema),
    async (req, res) => {
      const updated = await monitoringService.ingestTelemetry(
        String(req.params.id),
        req.body,
        getActor(req),
        'Ingested manual telemetry packet'
      );
      res.json(updated);
    }
  );

  router.post(
    '/beds/:id/simulate',
    validateBody(simulatePresetSchema),
    async (req, res) => {
      const preset = req.body.preset as SimulationPreset;
      const updated = await monitoringService.simulatePreset(
        String(req.params.id),
        preset,
        getActor(req)
      );
      res.json(updated);
    }
  );

  return router;
}
