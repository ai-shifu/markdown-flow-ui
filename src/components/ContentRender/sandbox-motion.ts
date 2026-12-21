const motionSelector =
  '[data-mf-motion="compare"],[data-mf-motion="sequence"],[data-mf-motion="bar"],[data-mf-motion="pop"]';

/** Animate only opted-in lesson objects. Their final state belongs to the author. */
export function watchSandboxMotion(root: HTMLElement): () => void {
  const win = root.ownerDocument.defaultView;
  if (!win?.IntersectionObserver || !root.animate) return () => {};
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const running = new Set<Animation>();
  const waiting = new Map<Element, Animation[]>();
  const pending = new Set<Element>();
  const tallGroups = new Map<Element, IntersectionObserver>();
  let disposed = false;
  let frame = 0;
  let lastTop = 0;
  let settledSince = 0;
  let startedWaiting = 0;

  const prepare = (target: Element) => {
    if (disposed || reduced?.matches || !root.contains(target)) return;
    if (waiting.has(target)) return;
    const animations: Animation[] = [];
    const kind = target.getAttribute("data-mf-motion");
    const group = kind === "compare" || kind === "sequence";
    const items = group ? Array.from(target.children) : [target];
    const interval = Math.min(
      kind === "compare" ? 480 : 260,
      1550 / Math.max(1, items.length - 1)
    );
    const rtl = win.getComputedStyle(target).direction === "rtl";

    items.forEach((item, index) => {
      // Animating transforms here avoids writing inline styles on every frame,
      // which would force the parent iframe to measure its content again.
      let start: Keyframe;
      let duration = 850;
      let easing = "cubic-bezier(.2,.74,.25,1)";
      switch (kind) {
        case "compare":
          start = {
            translate: (index % 2 === 0) !== rtl ? "-15% 0" : "15% 0",
            scale: "0.68",
            opacity: 0.16,
          };
          duration = 1120;
          easing = "cubic-bezier(.34,.02,.16,1)";
          break;
        case "sequence":
          start = { translate: "0 -85%", scale: "0.35", opacity: 0.08 };
          easing = "cubic-bezier(.32,.07,.18,1.18)";
          break;
        case "bar":
          start = {
            scale: "0.01 1",
            transformOrigin: rtl ? "right center" : "left center",
          };
          break;
        case "pop":
          start = { translate: "0 80%", scale: "0.35", opacity: 0.15 };
          easing = "cubic-bezier(.22,.1,.2,1.28)";
          break;
        default:
          return;
      }
      const end =
        kind === "bar" ? { transformOrigin: start.transformOrigin } : {};
      const animation = item.animate([start, end], {
        duration,
        easing,
        delay: group ? 220 + index * interval : 0,
        fill: "backwards",
      });
      // Prime the entry pose before paint so the final state never flashes first.
      animation.pause();
      animations.push(animation);
      running.add(animation);
      animation.onfinish = animation.oncancel = () => running.delete(animation);
    });
    if (!animations.length) return;
    waiting.set(target, animations);
    visible.observe(target);
  };

  // A reading feed mounts multiple iframes ahead of the reader. Wait for
  // the outer frame to settle so a scroll doesn't consume the animation.
  const settle = (time: number) => {
    frame = 0;
    if (disposed || !pending.size) return;
    const top = win.frameElement?.getBoundingClientRect().top ?? 0;
    if (Math.abs(top - lastTop) > 1) {
      settledSince = time;
      lastTop = top;
    }
    // Never hold a diagram in its entry pose during a continuous slow scroll.
    if (time - settledSince < 130 && time - startedWaiting < 1500) {
      frame = win.requestAnimationFrame(settle);
      return;
    }
    pending.forEach((target) => {
      unobserve(target);
      waiting.get(target)?.forEach((animation) => animation.play());
      waiting.delete(target);
    });
    pending.clear();
  };
  const onVisibility: IntersectionObserverCallback = (entries) => {
    if (disposed) return;
    for (const entry of entries) {
      const { target, isIntersecting, boundingClientRect, rootBounds } = entry;
      if (!waiting.has(target)) continue;
      const height = boundingClientRect.height;
      const viewport = rootBounds?.height || height;
      const required = Math.min(height, viewport) / 4;
      if (isIntersecting && entry.intersectionRect.height >= required) {
        pending.add(target);
      } else {
        pending.delete(target);
        // Thresholds are fractions of the target. A long sequence may
        // never expose 25% of itself, even when it fills the entire feed.
        if (isIntersecting && height > viewport && !tallGroups.has(target)) {
          const observer = new win.IntersectionObserver(onVisibility, {
            threshold: required / height,
          });
          visible.unobserve(target);
          tallGroups.set(target, observer);
          observer.observe(target);
        }
      }
    }
    if (pending.size && !frame) {
      startedWaiting = win.performance.now();
      frame = win.requestAnimationFrame(settle);
    }
  };
  const visible = new win.IntersectionObserver(onVisibility, {
    threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25],
  });
  const unobserve = (target: Element) => {
    visible.unobserve(target);
    tallGroups.get(target)?.disconnect();
    tallGroups.delete(target);
  };

  const visit = (node: Node, callback: (target: Element) => void) => {
    if (node.nodeType !== 1) return;
    const element = node as Element;
    if (element.matches(motionSelector)) callback(element);
    element.querySelectorAll(motionSelector).forEach(callback);
  };
  visit(root, prepare);
  const changes = new win.MutationObserver((records) => {
    for (const record of records) {
      record.removedNodes.forEach((node) =>
        visit(node, (target) => {
          pending.delete(target);
          waiting.get(target)?.forEach((animation) => animation.cancel());
          waiting.delete(target);
          unobserve(target);
        })
      );
      record.addedNodes.forEach((node) => visit(node, prepare));
    }
  });
  changes.observe(root, { childList: true, subtree: true });

  const cancel = () => {
    running.forEach((animation) => animation.cancel());
    running.clear();
    visible.disconnect();
    tallGroups.forEach((observer) => observer.disconnect());
    tallGroups.clear();
    waiting.clear();
    pending.clear();
  };
  reduced?.addEventListener?.("change", cancel);
  return () => {
    disposed = true;
    changes.disconnect();
    if (frame) win.cancelAnimationFrame(frame);
    reduced?.removeEventListener?.("change", cancel);
    cancel();
  };
}
