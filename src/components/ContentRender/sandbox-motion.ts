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
  const intersecting = new Set<Element>();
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
          // Keep the scaled entry pose inside its own line box. Observing a
          // translated word below the last line can leave it paused forever.
          start = { translate: "0 30%", scale: "0.35", opacity: 0.15 };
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
  // Thresholds measure area, so a narrow slice of a long sequence can
  // fill the feed without crossing one. Reobserve on actual geometry changes
  // to get current clipping from the browser, including across the iframe.
  const refresh = () => {
    intersecting.forEach((target) => {
      visible.unobserve(target);
      visible.observe(target);
    });
  };
  const sizes = win.ResizeObserver
    ? new win.ResizeObserver(refresh)
    : undefined;
  // A sibling can move a long group across the visibility cutoff without
  // resizing it or crossing any area threshold. Only monitor layout changes
  // while at least one group intersects the feed.
  const layout = new win.MutationObserver(refresh);
  let listeners: AbortController | undefined;
  const track = (target: Element) => {
    if (intersecting.has(target)) return;
    intersecting.add(target);
    sizes?.observe(target);
    if (listeners) return;
    listeners = new win.AbortController();
    layout.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["style", "class", "hidden", "open", "width", "height"],
    });
    listeners.signal.addEventListener("abort", () => layout.disconnect());
    for (const event of ["load", "transitionend", "animationend"]) {
      root.addEventListener(event, refresh, {
        capture: true,
        signal: listeners.signal,
      });
    }
    for (const view of [win, win.frameElement?.ownerDocument.defaultView]) {
      view?.addEventListener("scroll", refresh, {
        capture: true,
        signal: listeners.signal,
      });
      view?.addEventListener("resize", refresh, { signal: listeners.signal });
    }
  };
  const untrack = (target: Element) => {
    pending.delete(target);
    if (!intersecting.delete(target)) return;
    sizes?.unobserve(target);
    if (!intersecting.size) {
      listeners?.abort();
      listeners = undefined;
    }
  };
  const visible = new win.IntersectionObserver(
    (entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const { target, boundingClientRect, rootBounds } = entry;
        if (!waiting.has(target)) continue;
        if (!entry.isIntersecting) {
          untrack(target);
          continue;
        }
        track(target);
        const height = boundingClientRect.height;
        const required = Math.min(height, rootBounds?.height || height) / 4;
        if (entry.intersectionRect.height >= required) pending.add(target);
        else pending.delete(target);
      }
      if (pending.size && !frame) {
        startedWaiting = win.performance.now();
        frame = win.requestAnimationFrame(settle);
      }
    },
    { threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25] }
  );
  const unobserve = (target: Element) => {
    visible.unobserve(target);
    untrack(target);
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
    listeners?.abort();
    listeners = undefined;
    sizes?.disconnect();
    intersecting.clear();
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
