import tailwindScript from "./vendor/tailwindcss-v3.min.js?raw";
import daisyuiCss from "./vendor/daisyui-v4.min.css?raw";
import gsapScript from "gsap/dist/gsap.min.js?raw";
import drawSvgScript from "gsap/dist/DrawSVGPlugin.min.js?raw";
import motionPathScript from "gsap/dist/MotionPathPlugin.min.js?raw";
import morphSvgScript from "gsap/dist/MorphSVGPlugin.min.js?raw";
import roughNotationScript from "rough-notation/lib/rough-notation.iife.js?raw";
import { renderSandboxIcons } from "./sandbox-icons";
import { refreshTailwindRuntime } from "./utils/tailwind-runtime";

export { refreshTailwindRuntime };

type AnnotationAPI = typeof import("rough-notation");
type VisualWindow = Window & {
  RoughNotation?: AnnotationAPI;
  gsap?: typeof import("gsap").gsap;
  IntersectionObserver?: typeof IntersectionObserver;
};

/** Prepare one HTML revision. Rough Notation owns window listeners as well as SVGs. */
export function prepareSandboxVisuals(container: HTMLElement): () => void {
  renderSandboxIcons(container);
  const win = container.ownerDocument.defaultView as VisualWindow | null;
  const api = win?.RoughNotation;
  if (!api || !win) return () => {};

  const annotations = new Set<ReturnType<AnnotationAPI["annotate"]>>();
  const annotate = api.annotate;
  api.annotate = (element, options) => {
    const reduced = win.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const annotation = annotate(
      element,
      reduced ? { ...options, animate: false } : options
    );
    annotations.add(annotation);
    return annotation;
  };
  // Observe each cue in its own document. A later page in the reading feed
  // may be mounted long before the learner scrolls to its diagram.
  const tweens: gsap.core.Tween[] = [];
  let disposed = false;
  const show = (target: Element) => {
    if (disposed || !container.contains(target)) return;
    const reduced = !!win.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;
    if (target.localName === "path") {
      if (win.gsap && !reduced) {
        // DrawSVG treats the first dash as the full length of a dashed stroke.
        const pattern = win.getComputedStyle(target).strokeDasharray;
        if (pattern && pattern !== "none") return;
        tweens.push(
          win.gsap.from(target, {
            drawSVG: 0,
            duration: 0.95,
            ease: "power1.inOut",
          })
        );
      }
      return;
    }
    const type = target.getAttribute("data-mf-mark");
    if (type !== "circle" && type !== "underline") return;
    const style = win.getComputedStyle(target);
    api
      .annotate(target as HTMLElement, {
        type,
        animate: !reduced,
        color: style.color,
        multiline: true,
        rtl: style.direction === "rtl",
        padding: type === "circle" ? 4 : 1,
        animationDuration: 850,
      })
      .show();
  };
  const targets = container.querySelectorAll(
    'span[data-mf-mark="underline"], span[data-mf-mark="circle"], svg path[data-mf-draw]'
  );
  const observer =
    targets.length && win.IntersectionObserver
      ? new win.IntersectionObserver((entries, self) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            self.unobserve(entry.target);
            show(entry.target);
          }
        })
      : undefined;
  targets.forEach((target) => {
    if (observer) observer.observe(target);
    else show(target);
  });

  return () => {
    disposed = true;
    observer?.disconnect();
    tweens.forEach((tween) => tween.revert());
    api.annotate = annotate;
    annotations.forEach((annotation) => annotation.remove());
  };
}

/** Load local browser builds in the iframe realm, never on the host window. */
export function injectBlackboardLibraries(doc: Document): void {
  const appendScript = (source: string) => {
    const script = doc.createElement("script");
    script.textContent = source;
    doc.head.appendChild(script);
  };

  // The Play CDN script replaces window.tailwind with its Proxy during execution.
  appendScript(tailwindScript);
  refreshTailwindRuntime(doc);

  const daisyuiEl = doc.createElement("style");
  daisyuiEl.textContent = daisyuiCss;
  doc.head.appendChild(daisyuiEl);

  // Each plugin's browser build registers itself with the already loaded GSAP core.
  appendScript(gsapScript);
  appendScript(drawSvgScript);
  appendScript(motionPathScript);
  appendScript(morphSvgScript);
  appendScript(roughNotationScript);
}
