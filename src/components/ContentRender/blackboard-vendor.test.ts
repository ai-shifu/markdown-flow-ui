// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { prepareSandboxVisuals } from "./blackboard-vendor";

afterEach(() => {
  document.body.replaceChildren();
});

it("enhances only empty, supported icons in this iframe, once", () => {
  document.body.innerHTML = '<i data-lucide="brain"></i><iframe></iframe>';
  const doc = document.querySelector("iframe")!.contentDocument!;
  doc.body.innerHTML = `
    <i data-lucide="brain" class="accent"></i>
    <i data-lucide="arrow-right"></i>
    <i data-lucide="unknown"></i>
    <i data-lucide="constructor"></i>
    <i data-lucide="brain">Keep this</i>
    <span data-lucide="check">Heading</span>
    <svg viewBox="0 0 10 20"></svg>`;
  prepareSandboxVisuals(doc.body);
  prepareSandboxVisuals(doc.body);
  expect(document.querySelector("i svg")).toBeNull();
  expect(doc.body.querySelectorAll("i svg")).toHaveLength(2);
  const icon = doc.body.querySelector(".accent svg")!;
  expect(icon.ownerDocument).toBe(doc);
  expect(icon.getAttribute("stroke")).toBe("currentColor");
  expect(icon.getAttribute("aria-hidden")).toBe("true");
  expect(icon.getAttribute("width")).toBe("1em");
  expect(icon.querySelector("path")).not.toBeNull();
  expect(doc.body.textContent).toContain("Keep this");
  expect(doc.body.querySelector("span")!.innerHTML).toBe("Heading");
  expect(doc.body.querySelector("svg[viewBox='0 0 10 20']")).not.toBeNull();
});

it.each([true, false])(
  "honors reduced motion (%s) and removes stale annotations",
  (matches) => {
    const frame = document.createElement("iframe");
    document.body.appendChild(frame);
    const win = frame.contentWindow!;
    const remove = vi.fn();
    const annotate = vi.fn(
      (_element: HTMLElement, _config: { animate: boolean }) => ({ remove })
    );
    const api = { annotate };
    Object.assign(win, {
      matchMedia: vi.fn(() => ({ matches })),
      RoughNotation: api,
    });
    const root = frame.contentDocument!.body;
    const dispose = prepareSandboxVisuals(root);
    api.annotate(root, { animate: true });
    expect(annotate).toHaveBeenCalledWith(root, { animate: !matches });
    expect(remove).not.toHaveBeenCalled();
    dispose();
    expect(remove).toHaveBeenCalledOnce();
    expect(api.annotate).toBe(annotate);
  }
);

it.each([true, false])(
  "marks only supported spans and traces visible paths (reduced: %s)",
  (reduced) => {
    const frame = document.createElement("iframe");
    document.body.appendChild(frame);
    const win = frame.contentWindow!;
    const show = vi.fn(),
      remove = vi.fn(),
      revert = vi.fn();
    const annotate = vi.fn(() => ({ show, remove }));
    const from = vi.fn(() => ({ revert }));
    Object.assign(win, {
      matchMedia: () => ({ matches: reduced }),
      RoughNotation: { annotate },
      gsap: { from },
    });
    const root = frame.contentDocument!.body;
    root.innerHTML =
      '<span data-mf-mark="underline">Keyword</span><span data-mf-mark="unknown">Other</span><svg><path data-mf-draw d="M1 2 H8"/><path d="M0 1 H3"/></svg>';
    const dispose = prepareSandboxVisuals(root);
    expect(show).toHaveBeenCalledOnce();
    expect(annotate).toHaveBeenCalledWith(
      root.firstChild,
      expect.objectContaining({ type: "underline", animate: !reduced })
    );
    expect(from).toHaveBeenCalledTimes(reduced ? 0 : 1);
    if (!reduced)
      expect(from).toHaveBeenCalledWith(
        root.querySelector("path"),
        expect.objectContaining({ drawSVG: 0 })
      );
    dispose();
    expect(remove).toHaveBeenCalledOnce();
    expect(revert).toHaveBeenCalledTimes(reduced ? 0 : 1);
    expect(root.textContent).toBe("KeywordOther");
  }
);

it("waits for an offscreen mark and discards queued callbacks on replacement", () => {
  const frame = document.createElement("iframe");
  document.body.appendChild(frame);
  const win = frame.contentWindow!;
  const root = frame.contentDocument!.body;
  root.innerHTML = '<span data-mf-mark="circle">Visible later</span>';
  const show = vi.fn(),
    remove = vi.fn(),
    disconnect = vi.fn(),
    unobserve = vi.fn(),
    observe = vi.fn();
  let deliver!: (visible: boolean) => void;
  Object.assign(win, {
    IntersectionObserver: class {
      constructor(callback: IntersectionObserverCallback) {
        deliver = (visible) =>
          callback(
            [
              {
                target: root.firstElementChild!,
                isIntersecting: visible,
              } as IntersectionObserverEntry,
            ],
            this as unknown as IntersectionObserver
          );
      }
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
    },
    RoughNotation: { annotate: () => ({ show, remove }) },
  });
  const dispose = prepareSandboxVisuals(root);
  expect(observe).toHaveBeenCalledWith(root.firstElementChild);
  deliver(false);
  expect(show).not.toHaveBeenCalled();
  deliver(true);
  expect(show).toHaveBeenCalledOnce();
  expect(unobserve).toHaveBeenCalledOnce();
  dispose();
  expect(disconnect).toHaveBeenCalledOnce();
  deliver(true);
  expect(show).toHaveBeenCalledOnce();
  expect(remove).toHaveBeenCalledOnce();
});

it("keeps observing later cues even if the first dozen are off screen", () => {
  const frame = document.createElement("iframe");
  document.body.appendChild(frame);
  const root = frame.contentDocument!.body;
  root.innerHTML =
    '<span data-mf-mark="underline">Earlier</span>'.repeat(12) +
    '<svg><path data-mf-draw d="M0 1 H3" /></svg>';
  const observe = vi.fn();
  Object.assign(frame.contentWindow!, {
    RoughNotation: { annotate: vi.fn() },
    IntersectionObserver: class {
      observe = observe;
      disconnect = vi.fn();
    },
  });
  const dispose = prepareSandboxVisuals(root);
  expect(observe).toHaveBeenCalledTimes(13);
  expect(observe).toHaveBeenLastCalledWith(root.querySelector("path"));
  dispose();
});
