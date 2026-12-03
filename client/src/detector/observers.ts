import type { DetectorSignal } from './types';

const Z_INDEX_THRESHOLD = 9999;
const MIN_AREA_PCT = 15;

export function isOwnProctorNode(node: Node): boolean {
  if (!(node instanceof Element)) return false;
  return Boolean(node.closest('[data-proctor="1"]'));
}

export function getOverlayShape(el: Element): { zIndex: number; areaPct: number; tag: string } | null {
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return null;
  if (style.position !== 'fixed' && style.position !== 'absolute') return null;

  const zIndex = Number.parseInt(style.zIndex, 10);
  if (!Number.isFinite(zIndex) || zIndex <= Z_INDEX_THRESHOLD) return null;

  const rect = el.getBoundingClientRect();
  const viewportArea = Math.max(window.innerWidth * window.innerHeight, 1);
  const areaPct = Math.round(((rect.width * rect.height) / viewportArea) * 100);
  if (areaPct < MIN_AREA_PCT) return null;

  return { zIndex, areaPct, tag: el.tagName.slice(0, 16) };
}

export function attachObservers(onSignal: (signal: DetectorSignal) => void): () => void {
  const seenElements = new WeakSet<Element>();

  const inspectElement = (el: Element, isRootChild: boolean) => {
    if (seenElements.has(el) || isOwnProctorNode(el)) return;

    if (el.shadowRoot) {
      seenElements.add(el);
      onSignal({
        code: 'OPEN_SHADOW_ROOT',
        t: Date.now(),
        meta: { tag: el.tagName.slice(0, 16) },
      });
    }

    const shape = getOverlayShape(el);
    if (shape) {
      seenElements.add(el);
      onSignal({
        code: 'FIXED_HIGH_Z_NODE',
        t: Date.now(),
        meta: shape,
      });
      return;
    }

    if (isRootChild && el.tagName !== 'BODY' && el.tagName !== 'HEAD') {
      seenElements.add(el);
      onSignal({
        code: 'FOREIGN_ROOT_NODE',
        t: Date.now(),
        meta: { tag: el.tagName.slice(0, 16) },
      });
    }
  };

  const bodyObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          inspectElement(node, false);
        }
      }
    }
  });

  const rootObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          inspectElement(node, true);
        }
      }
    }
  });

  if (document.body) {
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }
  rootObserver.observe(document.documentElement, { childList: true });

  const onBlur = () => {
    onSignal({ code: 'WINDOW_BLUR', t: Date.now(), meta: { hidden: document.hidden } });
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      onSignal({ code: 'TAB_HIDDEN', t: Date.now(), meta: { state: 'hidden' } });
    }
  };

  const onPointerLeave = () => {
    onSignal({ code: 'POINTER_LEAVE', t: Date.now() });
  };

  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData('text') || '';
    if (text.length >= 120) {
      onSignal({
        code: 'LARGE_PASTE',
        t: Date.now(),
        meta: { length: text.length },
      });
    }
  };

  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);
  document.documentElement.addEventListener('mouseleave', onPointerLeave);
  document.addEventListener('paste', onPaste, true);

  return () => {
    bodyObserver.disconnect();
    rootObserver.disconnect();
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    document.removeEventListener('paste', onPaste, true);
  };
}
