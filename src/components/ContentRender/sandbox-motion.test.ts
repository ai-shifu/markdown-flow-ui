// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { watchSandboxMotion } from "./sandbox-motion";

afterEach(() => document.body.replaceChildren());

function lesson(reduced = false) {
  const frame = document.createElement("iframe");
  document.body.appendChild(frame);
  const win = frame.contentWindow!;
  const root = frame.contentDocument!.body;
  root.innerHTML =
    '<div data-mf-motion="sequence"><span>A</span><span>B</span><span>C</span></div><div data-mf-motion="unknown">No effect</div>';
  const group = root.firstElementChild!;
  const observe = vi.fn(),
    disconnect = vi.fn();
  let intersect!: (visible: boolean) => void;
  let tick!: FrameRequestCallback;
  let preference!: () => void;
  const animate = vi.fn(
    (_frames: Keyframe[], _options: KeyframeAnimationOptions) => ({
      pause: vi.fn(),
      play: vi.fn(),
      cancel: vi.fn(),
    })
  );
  Object.assign((win as Window & typeof globalThis).Element.prototype, {
    animate,
  });
  Object.assign(win, {
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      tick = callback;
      return 1;
    },
    cancelAnimationFrame: vi.fn(),
    matchMedia: () => ({
      matches: reduced,
      addEventListener: (_name: string, callback: () => void) => {
        preference = callback;
      },
      removeEventListener: vi.fn(),
    }),
    IntersectionObserver: class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = (visible) =>
          callback(
            [
              {
                target: group,
                isIntersecting: visible,
                intersectionRatio: visible ? 1 : 0,
                boundingClientRect: { height: 100 },
                intersectionRect: { height: visible ? 100 : 0 },
              } as IntersectionObserverEntry,
            ],
            this as unknown as IntersectionObserver
          );
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    },
  });
  let top = 650;
  vi.spyOn(frame, "getBoundingClientRect").mockImplementation(
    () => ({ top }) as DOMRect
  );
  const stop = watchSandboxMotion(root);
  return {
    root,
    group,
    observe,
    disconnect,
    animate,
    intersect,
    stop,
    change: () => preference(),
    tick: (time: number, y: number) => {
      top = y;
      tick(time);
    },
  };
}

it("holds the sequence during scroll and plays it in order after settling", () => {
  const { group, observe, animate, intersect, tick, stop, disconnect } =
    lesson();
  expect(observe).toHaveBeenCalledTimes(1);
  expect(observe).toHaveBeenCalledWith(group);
  expect(animate.mock.calls.map(([, options]) => options.delay)).toEqual([
    220, 480, 740,
  ]);
  const first = animate.mock.results[0].value;
  expect(first.pause).toHaveBeenCalledOnce();
  intersect(true);
  tick(120, 420);
  tick(245, 320);
  tick(380, 160);
  expect(first.play).not.toHaveBeenCalled();
  tick(520, 160);
  expect(first.play).toHaveBeenCalledOnce();
  stop();
  expect(first.cancel).toHaveBeenCalledOnce();
  expect(disconnect).toHaveBeenCalledOnce();
});

it("leaves the final values visible without motion when reduced", async () => {
  const { root, animate, stop } = lesson(true);
  root.insertAdjacentHTML(
    "beforeend",
    '<div data-mf-motion="bar" style="width:60%"></div>'
  );
  await Promise.resolve();
  expect(animate).not.toHaveBeenCalled();
  expect(root.textContent).toContain("ABC");
  expect(
    root.querySelector<HTMLElement>("[data-mf-motion=bar]")?.style.width
  ).toBe("60%");
  stop();
});

it("cancels pending and newly inserted objects when the motion preference changes", async () => {
  const { root, animate, stop, change } = lesson();
  root.insertAdjacentHTML(
    "beforeend",
    '<p><span data-mf-motion="pop">D</span></p>'
  );
  await Promise.resolve();
  expect(animate).toHaveBeenCalledTimes(4);
  change();
  for (const animation of animate.mock.results)
    expect(animation.value.cancel).toHaveBeenCalledOnce();
  stop();
  root.insertAdjacentHTML("beforeend", '<div data-mf-motion="bar"></div>');
  await Promise.resolve();
  expect(animate).toHaveBeenCalledTimes(4);
});
