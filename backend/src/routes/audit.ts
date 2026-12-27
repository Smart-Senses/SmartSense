import { Router } from 'express';
import { MonitoringService } from '../services/monitoringService.js';

export function createAuditRouter(monitoringService: MonitoringService): Router {
  const router = Router();

  router.get('/audit', (req, res) => {
    const rawLimit = Number.parseInt(String(req.query.limit ?? '40'), 10);
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(120, rawLimit))
      : 40;
    res.json({ entries: monitoringService.getAuditLog(limit) });
  });

  return router;
}
