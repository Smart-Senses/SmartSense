import fs from 'node:fs/promises';
import path from 'node:path';
import { PersistedDatabase } from '../types/monitoring.js';
import { createSeedDatabase } from '../domain/seed.js';

export class JsonStore {
  private data: PersistedDatabase;
  private writeQueue: Promise<void> = Promise.resolve();

  private constructor(
    private readonly filePath: string,
    initialData: PersistedDatabase
  ) {
    this.data = initialData;
  }

  static async create(filePath: string): Promise<JsonStore> {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as PersistedDatabase;
      if (parsed && Array.isArray(parsed.beds)) {
        return new JsonStore(filePath, parsed);
      }
    } catch {
      // Seed cleanly when no persisted state exists yet.
    }

    const seeded = createSeedDatabase();
    const store = new JsonStore(filePath, seeded);
    await store.persist();
    return store;
  }

  getSnapshot(): PersistedDatabase {
    return structuredClone(this.data);
  }

  getState(): PersistedDatabase {
    return this.data;
  }

  async mutate<T>(fn: (db: PersistedDatabase) => T): Promise<T> {
    const result = fn(this.data);
    await this.persist();
    return result;
  }

  async resetToSeed(): Promise<PersistedDatabase> {
    this.data = createSeedDatabase();
    await this.persist();
    return this.getSnapshot();
  }

  private persist(): Promise<void> {
    const payload = JSON.stringify(this.data, null, 2);
    const tmpPath = `${this.filePath}.tmp`;
    this.writeQueue = this.writeQueue
      .catch(() => undefined)
      .then(async () => {
        await fs.writeFile(tmpPath, payload, 'utf8');
        await fs.rename(tmpPath, this.filePath);
      });
    return this.writeQueue;
  }
}
