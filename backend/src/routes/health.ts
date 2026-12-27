import { Router } from 'express';
import { MonitoringService } from '../services/monitoringService.js';

export function createHealthRouter(monitoringService: MonitoringService): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const snapshot = monitoringService.getSnapshot();
    res.json({
      status: 'ok',
      service: 'smartsense-api',
      timestamp: new Date().toISOString(),
      simulatorEnabled: snapshot.simulatorEnabled,
      bedCount: snapshot.summary.totalBeds,
      activeAlerts: snapshot.summary.activeAlerts,
    });
  });

  return router;
}
