import type { DetectorSignal } from './types';

const MAX_BATCH_SIZE = 50;
const MAX_BUFFER_SIZE = 200;

export class SignalBatcher {
  private buffer: DetectorSignal[] = [];
  private timer: number | null = null;
  private flushing = false;
  private readonly flushIntervalMs: number;
  private readonly emitBatch: (signals: DetectorSignal[]) => Promise<void> | void;

  constructor(
    emitBatch: (signals: DetectorSignal[]) => Promise<void> | void,
    flushIntervalMs = 2500,
  ) {
    this.emitBatch = emitBatch;
    this.flushIntervalMs = flushIntervalMs;
  }

  start(): void {
    if (this.timer !== null) return;
    this.timer = window.setInterval(() => {
      void this.flush();
    }, this.flushIntervalMs);
  }

  push(signal: DetectorSignal): void {
    if (this.buffer.length >= MAX_BUFFER_SIZE) {
      this.buffer.shift();
    }
    this.buffer.push(signal);

    // Flush promptly on strong fingerprint signal while keeping batching active
    if (signal.code === 'KNOWN_FINGERPRINT' && this.buffer.length >= 1) {
      void this.flush();
    }
  }

  async flush(): Promise<void> {
    if (this.flushing || this.buffer.length === 0) return;

    const batch = this.buffer.splice(0, MAX_BATCH_SIZE);
    this.flushing = true;
    try {
      await this.emitBatch(batch);
    } catch {
      // Re-queue at the front for next retry / HTTP fallback
      const remainingCapacity = Math.max(MAX_BUFFER_SIZE - this.buffer.length, 0);
      this.buffer.unshift(...batch.slice(0, remainingCapacity));
    } finally {
      this.flushing = false;
    }
  }

  async stop(): Promise<void> {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    await this.flush();
  }
}
