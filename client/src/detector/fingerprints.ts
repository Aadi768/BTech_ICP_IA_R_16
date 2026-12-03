import type { DetectorSignal, FingerprintRule } from './types';

export const DEFAULT_FINGERPRINTS: FingerprintRule[] = [
  { tool: 'chrome-extension-iframe', matcherType: 'IFRAME_SRC', matcher: 'chrome-extension://' },
  { tool: 'sider', matcherType: 'SELECTOR', matcher: '[id*="sider" i], [class*="sider-ai" i], chatgpt-sidebar' },
  { tool: 'cluely', matcherType: 'SELECTOR', matcher: '[id*="cluely" i], [class*="cluely" i]' },
  { tool: 'grammarly', matcherType: 'SELECTOR', matcher: 'grammarly-desktop-integration, grammarly-extension' },
  { tool: 'demo-overlay', matcherType: 'SELECTOR', matcher: '[data-demo-overlay="1"], #demo-ai-overlay' },
];

export function matchFingerprints(
  rules: FingerprintRule[],
  seenMatches: Set<string>,
): DetectorSignal[] {
  const signals: DetectorSignal[] = [];
  const now = Date.now();

  for (const rule of rules) {
    const key = `${rule.tool}:${rule.matcherType}:${rule.matcher}`;
    if (seenMatches.has(key)) continue;

    let matched = false;
    if (rule.matcherType === 'SELECTOR') {
      try {
        const el = document.querySelector(rule.matcher);
        if (el && !el.closest('[data-proctor="1"]')) {
          matched = true;
        }
      } catch {
        // Ignore invalid admin-supplied CSS selector
      }
    } else if (rule.matcherType === 'IFRAME_SRC') {
      const iframes = document.querySelectorAll('iframe[src]');
      for (const frame of iframes) {
        if (frame.closest('[data-proctor="1"]')) continue;
        const src = frame.getAttribute('src') || '';
        if (src.startsWith(rule.matcher)) {
          matched = true;
          break;
        }
      }
    } else if (rule.matcherType === 'GLOBAL_VAR') {
      if (Object.prototype.hasOwnProperty.call(window, rule.matcher)) {
        matched = true;
      }
    }

    if (matched) {
      seenMatches.add(key);
      signals.push({
        code: 'KNOWN_FINGERPRINT',
        t: now,
        meta: {
          tool: rule.tool.slice(0, 48),
          matcherType: rule.matcherType,
          match: rule.matcher.slice(0, 80),
        },
      });
    }
  }

  return signals;
}
