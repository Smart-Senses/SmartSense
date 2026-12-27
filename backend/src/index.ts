import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

async function main() {
  const config = loadEnv();
  const { app, monitoringService } = await createApp(config);

  const timer = setInterval(() => {
    void monitoringService.runSimulationTick().catch((err) => {
      console.error('[SmartSense] Simulation tick failed:', err);
    });
  }, config.simulationIntervalMs);

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `[SmartSense API] Listening on http://0.0.0.0:${config.port} (${config.nodeEnv})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`[SmartSense API] Received ${signal}, shutting down...`);
    clearInterval(timer);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[SmartSense API] Failed to start:', err);
  process.exit(1);
});
