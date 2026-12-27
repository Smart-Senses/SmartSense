import { Request, Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { ActorInfo, MonitoringService } from '../services/monitoringService.js';
import { StreamBus } from '../services/streamBus.js';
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

const simulatorToggleSchema = z.object({
  enabled: z.boolean(),
});

export function createTelemetryRouter(
  monitoringService: MonitoringService,
  streamBus: StreamBus
): Router {
  const router = Router();

  router.get('/telemetry/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const initialPayload = {
      type: 'ward:update',
      timestamp: new Date().toISOString(),
      data: monitoringService.getSnapshot(),
    };
    res.write(`data: ${JSON.stringify(initialPayload)}\n\n`);

    const unsubscribe = streamBus.subscribe((event) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    });

    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 20_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  });

  router.post(
    '/simulator/toggle',
    validateBody(simulatorToggleSchema),
    async (req, res) => {
      const result = await monitoringService.setSimulatorEnabled(
        req.body.enabled,
        getActor(req)
      );
      res.json(result);
    }
  );

  router.post('/simulator/step', async (_req, res) => {
    const prev = monitoringService.getSnapshot().simulatorEnabled;
    if (!prev) {
      await monitoringService.setSimulatorEnabled(true, {
        role: 'biomed',
        name: 'Ward Simulator',
      });
      await monitoringService.runSimulationTick();
      await monitoringService.setSimulatorEnabled(false, {
        role: 'biomed',
        name: 'Ward Simulator',
      });
    } else {
      await monitoringService.runSimulationTick();
    }
    res.json(monitoringService.getSnapshot());
  });

  router.post('/ward/reset', async (req, res) => {
    const snapshot = await monitoringService.resetDemoData(getActor(req));
    res.json(snapshot);
  });

  router.get('/export/telemetry.csv', (_req, res) => {
    const csv = monitoringService.exportTelemetryCsv();
    const filename = `smartsense-ward-telemetry-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  });

  return router;
}
