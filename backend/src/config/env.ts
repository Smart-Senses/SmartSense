import path from 'node:path';

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  corsOrigins: string[];
  dataFile: string;
  simulationIntervalMs: number;
}

export function loadEnv(): EnvConfig {
  const port = Number.parseInt(process.env.PORT ?? '4000', 10);
  const rawCors = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
  const corsOrigins = rawCors
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const dataFile = path.resolve(
    process.cwd(),
    process.env.DATA_FILE ?? './data/smartsense.json'
  );

  const simulationIntervalMs = Number.parseInt(
    process.env.SIMULATION_INTERVAL_MS ?? '6000',
    10
  );

  return {
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    nodeEnv: process.env.NODE_ENV ?? 'development',
    corsOrigins,
    dataFile,
    simulationIntervalMs:
      Number.isFinite(simulationIntervalMs) && simulationIntervalMs >= 1500
        ? simulationIntervalMs
        : 6000,
  };
}
