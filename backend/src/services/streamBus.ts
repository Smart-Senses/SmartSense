import { EventEmitter } from 'node:events';

export type StreamEventName = 'ward:update' | 'alert:update' | 'simulator:state';

export interface StreamPayload {
  type: StreamEventName;
  timestamp: string;
  data: unknown;
}

export class StreamBus {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(200);
  }

  publish(type: StreamEventName, data: unknown): void {
    const event: StreamPayload = {
      type,
      timestamp: new Date().toISOString(),
      data,
    };
    this.emitter.emit('message', event);
  }

  subscribe(listener: (event: StreamPayload) => void): () => void {
    this.emitter.on('message', listener);
    return () => {
      this.emitter.off('message', listener);
    };
  }
}
