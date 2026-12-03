import { SignalBatcher } from './batcher';
import { DEFAULT_FINGERPRINTS } from './fingerprints';
import { attachObservers } from './observers';
import { startPeriodicScanner } from './scanner';
import type { DetectorOptions, DetectorSignal } from './types';

export type { DetectorOptions, DetectorSignal, FingerprintRule, SignalCode } from './types';

export interface DetectorHandle {
  stop: () => Promise<void>;
  getSignalCount: () => number;
}

export function startDetector(options: DetectorOptions): DetectorHandle {
  const {
    emitBatch,
    fingerprints = DEFAULT_FINGERPRINTS,
    flushIntervalMs = 2500,
    scanIntervalMs = 3000,
  } = options;

  let totalSignals = 0;
  const batcher = new SignalBatcher(emitBatch, flushIntervalMs);
  batcher.start();

  const handleSignal = (signal: DetectorSignal) => {
    totalSignals += 1;
    batcher.push(signal);
  };

  const detachObservers = attachObservers(handleSignal);
  const stopScanner = startPeriodicScanner(fingerprints, handleSignal, scanIntervalMs);

  return {
    stop: async () => {
      detachObservers();
      stopScanner();
      await batcher.stop();
    },
    getSignalCount: () => totalSignals,
  };
}
