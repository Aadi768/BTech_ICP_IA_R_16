export type SignalCode =
  | 'FIXED_HIGH_Z_NODE'
  | 'FOREIGN_ROOT_NODE'
  | 'FIXED_HIGH_Z_SCAN'
  | 'KNOWN_FINGERPRINT'
  | 'WINDOW_BLUR'
  | 'TAB_HIDDEN'
  | 'POINTER_LEAVE'
  | 'OPEN_SHADOW_ROOT'
  | 'DOM_NODE_DELTA'
  | 'LARGE_PASTE';

export type SignalMeta = Record<string, string | number | boolean>;

export interface DetectorSignal {
  code: SignalCode;
  t: number;
  meta?: SignalMeta;
}

export interface FingerprintRule {
  tool: string;
  matcherType: 'SELECTOR' | 'IFRAME_SRC' | 'GLOBAL_VAR';
  matcher: string;
}

export interface DetectorOptions {
  sessionId: string;
  emitBatch: (signals: DetectorSignal[]) => Promise<void> | void;
  fingerprints?: FingerprintRule[];
  flushIntervalMs?: number;
  scanIntervalMs?: number;
}
