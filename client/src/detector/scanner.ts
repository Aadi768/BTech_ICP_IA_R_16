import { matchFingerprints } from './fingerprints';
import { getOverlayShape, isOwnProctorNode } from './observers';
import type { DetectorSignal, FingerprintRule } from './types';

export function startPeriodicScanner(
  rules: FingerprintRule[],
  onSignal: (signal: DetectorSignal) => void,
  intervalMs = 3000,
): () => void {
  const seenOverlays = new WeakSet<Element>();
  const seenFingerprints = new Set<string>();
  const baselineNodeCount = document.body ? document.body.querySelectorAll('*').length : 0;
  let lastReportedDelta = 0;

  const runScan = () => {
    // 1. Fingerprint matcher
    const fpSignals = matchFingerprints(rules, seenFingerprints);
    for (const sig of fpSignals) {
      onSignal(sig);
    }

    // 2. Fixed high z-index scan on direct/top-level containers
    const candidates = document.body ? document.body.children : [];
    for (const el of candidates) {
      if (isOwnProctorNode(el) || seenOverlays.has(el)) continue;
      const shape = getOverlayShape(el);
      if (shape) {
        seenOverlays.add(el);
        onSignal({
          code: 'FIXED_HIGH_Z_SCAN',
          t: Date.now(),
          meta: shape,
        });
      }
    }

    // 3. Supporting DOM integrity node-count delta check
    if (document.body) {
      const currentCount = document.body.querySelectorAll('*').length;
      const delta = currentCount - baselineNodeCount;
      if (delta >= 80 && delta - lastReportedDelta >= 80) {
        lastReportedDelta = delta;
        onSignal({
          code: 'DOM_NODE_DELTA',
          t: Date.now(),
          meta: { delta },
        });
      }
    }
  };

  const timer = window.setInterval(runScan, intervalMs);
  return () => window.clearInterval(timer);
}
