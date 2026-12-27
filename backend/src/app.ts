import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { EnvConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAlertsRouter } from './routes/alerts.js';
import { createAuditRouter } from './routes/audit.js';
import { createBedsRouter } from './routes/beds.js';
import { createHealthRouter } from './routes/health.js';
import { createPilotRouter } from './routes/pilot.js';
import { createTelemetryRouter } from './routes/telemetry.js';
import { MonitoringService } from './services/monitoringService.js';
import { PilotService } from './services/pilotService.js';
import { StreamBus } from './services/streamBus.js';
import { JsonStore } from './storage/store.js';

export interface AppContext {
  app: Express;
  store: JsonStore;
  streamBus: StreamBus;
  monitoringService: MonitoringService;
  pilotService: PilotService;
}

export async function createApp(config: EnvConfig): Promise<AppContext> {
  const store = await JsonStore.create(config.dataFile);
  const streamBus = new StreamBus();
  const monitoringService = new MonitoringService(store, streamBus);
  const pilotService = new PilotService(store);

  const app = express();

  app.use(
    helmet({
      // Allow cross-origin frontend (Vercel) to connect to SSE & CSV downloads on Render
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (
          config.corsOrigins.includes('*') ||
          config.corsOrigins.includes(origin)
        ) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS policy`));
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-staff-role', 'x-staff-name'],
    })
  );

  app.use(express.json({ limit: '256kb' }));

  app.get('/', (_req, res) => {
    res.json({
      name: 'SmartSense Healthcare Monitoring API',
      status: 'running',
      healthEndpoint: '/api/health',
    });
  });

  app.use('/api', createHealthRouter(monitoringService));
  app.use('/api', createBedsRouter(monitoringService));
  app.use('/api', createAlertsRouter(monitoringService));
  app.use('/api', createTelemetryRouter(monitoringService, streamBus));
  app.use('/api', createPilotRouter(pilotService));
  app.use('/api', createAuditRouter(monitoringService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return {
    app,
    store,
    streamBus,
    monitoringService,
    pilotService,
  };
}
