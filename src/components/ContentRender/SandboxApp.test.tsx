// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SandboxApp from "./SandboxApp";
import { getContentRenderLocaleTexts } from "./contentRenderI18n";

afterEach(cleanup);

it("keeps the same loading card while the iframe holds newer HTML", () => {
  vi.useFakeTimers();
  try {
    const html = "<style>p { color: navy; }</style><p>Lesson</p>";
    const { container, rerender } = render(<SandboxApp html={html} />);
    const card = screen.getByRole("status");
    const content = container.querySelector<HTMLElement>(".sandbox-container");

    act(() => vi.advanceTimersByTime(200));
    rerender(<SandboxApp html={html} hasPendingHtml />);
    act(() => vi.advanceTimersByTime(800));
    expect(screen.getByRole("status")).toBe(card);
    expect(content?.style.pointerEvents).toBe("none");

    rerender(<SandboxApp html={html + "<p>Last chunk</p>"} />);
    act(() => vi.advanceTimersByTime(399));
    expect(screen.getByRole("status")).toBe(card);

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).toBeNull();
    expect(content?.style.pointerEvents).toBe("");
  } finally {
    vi.useRealTimers();
  }
});

it("honors direction overrides while keeping authored direction intact", () => {
  const { container, rerender } = render(
    <SandboxApp
      html={'<p dir="rtl">Authored direction</p>'}
      locale="ar-SA"
      dir="ltr"
    />
  );
  expect(container.querySelector(".sandbox-wrapper")?.getAttribute("dir")).toBe(
    "ltr"
  );
  expect(screen.getByText("Authored direction").getAttribute("dir")).toBe(
    "rtl"
  );
  rerender(<SandboxApp html="" locale="th-TH" dir="rtl" />);
  expect(container.querySelector(".sandbox-wrapper")?.getAttribute("dir")).toBe(
    "rtl"
  );
  expect(screen.getByRole("status").textContent).toContain(
    getContentRenderLocaleTexts("th-TH").sandboxLoadingText
  );
});

it("updates sandbox loading direction without overriding authored content direction", () => {
  const { container, rerender } = render(<SandboxApp html="" locale="ar-SA" />);
  const wrapper = container.querySelector(".sandbox-wrapper")!;
  expect(wrapper.getAttribute("dir")).toBe("rtl");
  expect(screen.getByRole("status").textContent).toContain(
    getContentRenderLocaleTexts("ar-SA").sandboxLoadingText
  );
  rerender(<SandboxApp html="" locale="ur-PK" />);
  expect(wrapper.getAttribute("dir")).toBe("rtl");
  expect(wrapper.getAttribute("lang")).toBe("ur-PK");
  expect(screen.getByRole("status").textContent).toContain(
    getContentRenderLocaleTexts("ur-PK").sandboxLoadingText
  );
  rerender(<SandboxApp html="" locale="th-TH" />);
  expect(wrapper.getAttribute("dir")).toBe("ltr");
  expect(screen.getByRole("status").textContent).toContain(
    getContentRenderLocaleTexts("th-TH").sandboxLoadingText
  );
  rerender(<SandboxApp html={'<p dir="ltr">Code: 123</p>'} locale="ar-SA" />);
  expect(wrapper.getAttribute("dir")).toBe("rtl");
  expect(screen.getByText("Code: 123").getAttribute("dir")).toBe("ltr");
  rerender(<SandboxApp html="" />);
  expect(wrapper.hasAttribute("dir")).toBe(false);
});

it("renders static HTML immediately and only activates the latest screen when ready", async () => {
  const dispose = vi.fn();
  const prepare = vi.fn(() => dispose);
  let finish!: (fn: typeof prepare) => void;
  const visualsReady = new Promise<typeof prepare>((resolve) => {
    finish = resolve;
  });
  const { rerender, unmount } = render(
    <SandboxApp
      visualsReady={visualsReady}
      html={'<p>Old</p><script data-visual="old">void window.gsap;</script>'}
    />
  );
  const findScripts = () => document.querySelectorAll("script[data-visual]");
  expect(screen.getByText("Old")).toBeTruthy();
  expect(findScripts()).toHaveLength(0);
  rerender(
    <SandboxApp
      visualsReady={visualsReady}
      html={'<p>New</p><script data-visual="new">void window.gsap;</script>'}
    />
  );
  expect(screen.getByText("New")).toBeTruthy();
  await act(async () => finish(prepare));
  expect(prepare).toHaveBeenCalledTimes(1);
  expect(findScripts()).toHaveLength(1);
  expect(findScripts()[0].getAttribute("data-visual")).toBe("new");

  rerender(<SandboxApp visualsReady={visualsReady} html="<p>Next</p>" />);
  expect(dispose).toHaveBeenCalledOnce();
  expect(findScripts()).toHaveLength(0);
  unmount();
});

it("keeps authored scripts working after a vendor load failure", async () => {
  const visualsReady = Promise.resolve(undefined);
  const { rerender } = render(
    <SandboxApp
      visualsReady={visualsReady}
      html={"<p>Fallback</p><script data-legacy>void window.gsap;</script>"}
    />
  );
  await act(async () => {
    await visualsReady;
  });
  expect(document.querySelector("script[data-legacy]")).toBeTruthy();
  rerender(<SandboxApp visualsReady={visualsReady} html="<p>Other</p>" />);
});

it("runs ordinary scripts without waiting for the optional toolkit", () => {
  const { rerender } = render(
    <SandboxApp
      visualsReady={new Promise(() => {})}
      html="<p>Ready</p><script data-now></script>"
    />
  );
  expect(document.querySelector("script[data-now]")).toBeTruthy();
  rerender(<SandboxApp html="" />);
});

it("prepares a marked phrase without an icon or lesson script", async () => {
  const prepare = vi.fn(() => vi.fn());
  const visualsReady = Promise.resolve(prepare);
  render(
    <SandboxApp
      visualsReady={visualsReady}
      html='<span data-mf-mark="circle">Read</span>'
    />
  );
  await act(async () => {
    await visualsReady;
  });
  expect(prepare).toHaveBeenCalledOnce();
  expect(screen.getByText("Read")).toBeTruthy();
});

it.each([false, true])(
  "preserves the order of interleaved styles and scripts (toolkit: %s)",
  async (needsToolkit) => {
    const visualsReady = Promise.resolve(() => () => {});
    const html = `<p id="example">Lesson</p>
      <style>#example { width: 20px; }</style>
      <script data-measure>
        ${needsToolkit ? "void window.gsap;" : ""}
        document.currentScript.dataset.measure = getComputedStyle(document.querySelector("#example")).width;
      </script>
      <style>#example { width: 40px; }</style>
      <script data-measure>
        document.currentScript.dataset.measure = getComputedStyle(document.querySelector("#example")).width;
      </script>`;
    const { rerender } = render(
      <SandboxApp html={html} visualsReady={visualsReady} />
    );
    const firstWidth = getComputedStyle(screen.getByText("Lesson")).width;
    if (needsToolkit)
      await act(async () => {
        await visualsReady;
      });
    expect(firstWidth).toBe(needsToolkit ? "20px" : "40px");
    const measurements = Array.from(
      document.querySelectorAll<HTMLScriptElement>("script[data-measure]"),
      (script) => script.dataset.measure
    );
    expect(measurements).toEqual(["20px", "40px"]);
    rerender(<SandboxApp html="" />);
  }
);

it("still initializes a script if visual setup throws", async () => {
  const visualsReady = Promise.resolve(() => {
    throw new Error("Unavailable visual effect");
  });
  const { container, rerender } = render(
    <SandboxApp
      visualsReady={visualsReady}
      html={
        "<button>Try</button><script data-fallback>void window.gsap;</script>"
      }
    />
  );
  await act(async () => {
    await visualsReady;
  });
  expect(document.querySelector("script[data-fallback]")).toBeTruthy();
  expect(container.querySelector("[inert]")).toBeNull();
  rerender(<SandboxApp html="" />);
});

it.each([false, true])(
  "keeps controls inactive until their script runs (overlay disabled: %s)",
  async (disableLoadingOverlay) => {
    vi.useFakeTimers();
    try {
      let finish!: () => void;
      const visualsReady = new Promise<undefined>((resolve) => {
        finish = () => resolve(undefined);
      });
      const { container, rerender } = render(
        <SandboxApp
          visualsReady={visualsReady}
          disableLoadingOverlay={disableLoadingOverlay}
          html={
            '<article onclick="void 0"><p>Lesson</p><a href="#more" onclick="return true">More</a></article><button>Predict</button><button inert>Locked</button><script data-init>void window.gsap;</script>'
          }
        />
      );
      const content =
        container.querySelector<HTMLElement>(".sandbox-container")!;
      const wrapper = container.querySelector(".sandbox-wrapper")!;
      act(() => vi.advanceTimersByTime(1200));
      expect(document.querySelector("script[data-init]")).toBeNull();
      const predict = screen.getByText("Predict");
      const click = vi.fn();
      const key = vi.fn();
      predict.addEventListener("click", click);
      predict.addEventListener("keydown", key);
      const link = screen.getByText("More");
      link.focus();
      expect(document.activeElement).toBe(link);
      predict.focus();
      expect(document.activeElement).not.toBe(predict);
      predict.click();
      predict.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      expect(click).not.toHaveBeenCalled();
      expect(key).not.toHaveBeenCalled();
      expect(screen.getByText("Lesson").closest("[inert]")).toBeNull();
      expect(screen.getByText("More").closest("[inert]")).toBeNull();
      expect(content.style.pointerEvents).toBe("");
      expect(wrapper.getAttribute("aria-busy")).toBe("false");
      expect(screen.queryByRole("status")).toBeNull();
      await act(async () => finish());
      expect(document.querySelector("script[data-init]")).toBeTruthy();
      act(() => vi.advanceTimersByTime(400));
      predict.focus();
      expect(document.activeElement).toBe(predict);
      predict.click();
      predict.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      expect(click).toHaveBeenCalledOnce();
      expect(key).toHaveBeenCalledOnce();
      expect(screen.getByText("Locked").hasAttribute("inert")).toBe(true);
      expect(content.style.pointerEvents).toBe("");
      expect(wrapper.getAttribute("aria-busy")).toBe("false");
      rerender(<SandboxApp html="" />);
    } finally {
      vi.useRealTimers();
    }
  }
);

it("preserves the control states set by a lesson during toolkit initialization", async () => {
  const { rerender } = render(
    <SandboxApp
      visualsReady={Promise.resolve(undefined)}
      html={`<button id="next">Next</button><button id="start" inert>Start</button>
        <script>
          void window.gsap;
          document.getElementById("next").setAttribute("inert", "");
          document.getElementById("start").removeAttribute("inert");
        </script>`}
    />
  );
  await act(async () => {});
  expect(screen.getByText("Start").hasAttribute("inert")).toBe(false);
  expect(screen.getByText("Next").hasAttribute("inert")).toBe(true);
  rerender(<SandboxApp html="" />);
});

it.each(["load", "error", "timeout"])(
  "preserves a lesson lock after external script %s",
  (result) => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <SandboxApp
          disableLoadingOverlay
          html={`<button>Continue</button><script data-lock="${result}" src="data:text/javascript,void%200"></script>`}
        />
      );
      const next = screen.getByText("Continue");
      next.setAttribute("inert", "");
      const hint = document.createElement("button");
      next.after(hint);
      hint.focus();
      expect(document.activeElement).not.toBe(hint);
      if (result === "timeout") {
        act(() => vi.advanceTimersByTime(5000));
      } else {
        document
          .querySelector(`script[data-lock="${result}"]`)!
          .dispatchEvent(new Event(result));
      }
      expect(next.hasAttribute("inert")).toBe(true);
      hint.focus();
      expect(document.activeElement).toBe(hint);
      rerender(<SandboxApp html="" />);
    } finally {
      vi.useRealTimers();
    }
  }
);

it("waits for local visual APIs before inserting an external lesson script", async () => {
  let finish!: (value: () => () => void) => void;
  const visualsReady = new Promise<() => () => void>((resolve) => {
    finish = resolve;
  });
  const prepare = vi.fn(() => {
    expect(document.querySelector("script[data-external]")).toBeNull();
    return vi.fn();
  });
  const { rerender } = render(
    <SandboxApp
      visualsReady={visualsReady}
      html={
        '<p>Diagram</p><script src="data:text/javascript,void%200" data-external></script>'
      }
    />
  );
  expect(screen.getByText("Diagram")).toBeTruthy();
  expect(document.querySelector("script[data-external]")).toBeNull();
  await act(async () => finish(prepare));
  expect(prepare).toHaveBeenCalledOnce();
  expect(document.querySelector("script[data-external]")).toBeTruthy();
  rerender(<SandboxApp html="" />);
});

it("runs a lesson once when optional visuals never become ready in time", async () => {
  vi.useFakeTimers();
  try {
    let finish!: (prepare: () => () => void) => void;
    const visualsReady = new Promise<() => () => void>((resolve) => {
      finish = resolve;
    });
    const { rerender } = render(
      <SandboxApp
        visualsReady={visualsReady}
        html={
          "<button>Continue</button><script data-timeout>void window.gsap;</script>"
        }
      />
    );
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(document.querySelectorAll("script[data-timeout]")).toHaveLength(1);
    const button = screen.getByText("Continue");
    button.focus();
    expect(document.activeElement).toBe(button);
    const late = vi.fn(() => vi.fn());
    await act(async () => finish(late));
    expect(late).not.toHaveBeenCalled();
    expect(document.querySelectorAll("script[data-timeout]")).toHaveLength(1);
    rerender(<SandboxApp html="" />);
  } finally {
    vi.useRealTimers();
  }
});

it("ignores classic nomodule scripts but waits for executable modules", () => {
  const prototype = HTMLScriptElement.prototype;
  const original = Object.getOwnPropertyDescriptor(prototype, "noModule");
  Object.defineProperty(prototype, "noModule", {
    configurable: true,
    get() {
      return this.hasAttribute("nomodule");
    },
  });
  try {
    const legacy = '<script nomodule src="legacy.js"></script>';
    const button = "<button>Begin</button>";
    const { rerender } = render(
      <SandboxApp
        visualsReady={new Promise<undefined>(() => {})}
        html={button + legacy + "<script data-now>void 0;</script>"}
      />
    );
    expect(document.querySelector("script[data-now]")).toBeTruthy();
    const begin = screen.getByText("Begin");
    begin.focus();
    expect(document.activeElement).toBe(begin);
    rerender(
      <SandboxApp
        html={
          button +
          legacy +
          '<script type="module" nomodule src="modern.js"></script>'
        }
      />
    );
    const next = screen.getByText("Begin");
    next.focus();
    expect(document.activeElement).not.toBe(next);
    document
      .querySelector('script[src="modern.js"]')!
      .dispatchEvent(new Event("load"));
    next.focus();
    expect(document.activeElement).toBe(next);
    rerender(<SandboxApp html="" />);
  } finally {
    if (original) Object.defineProperty(prototype, "noModule", original);
    else Reflect.deleteProperty(prototype, "noModule");
  }
});

it("unlocks controls when all external scripts have loaded or failed", async () => {
  const { rerender } = render(
    <SandboxApp
      disableLoadingOverlay
      visualsReady={Promise.resolve(undefined)}
      html={
        '<button>Check</button><script data-first src="data:text/javascript,void%200"></script><script data-last async src="data:text/javascript,void%200"></script>'
      }
    />
  );
  await act(async () => {});
  const button = screen.getByText("Check");
  const click = vi.fn();
  button.addEventListener("click", click);
  button.click();
  expect(click).not.toHaveBeenCalled();
  const first =
    document.querySelector<HTMLScriptElement>("script[data-first]")!;
  const last = document.querySelector<HTMLScriptElement>("script[data-last]")!;
  expect(first.async).toBe(false);
  expect(last.hasAttribute("async")).toBe(true);
  expect(last.async).not.toBe(false);
  first.dispatchEvent(new Event("load"));
  first.dispatchEvent(new Event("error"));
  button.click();
  expect(click).not.toHaveBeenCalled();
  last.dispatchEvent(new Event("error"));
  button.click();
  expect(click).toHaveBeenCalledOnce();
  rerender(<SandboxApp html="" />);
});

it("ignores stale external loads and bounds the wait for a stalled script", () => {
  vi.useFakeTimers();
  try {
    const html =
      '<button>Start</button><script data-hung src="data:text/javascript,void%200"></script>';
    const { rerender } = render(<SandboxApp html={html} />);
    const first = document.querySelector("script[data-hung]")!;
    act(() => vi.advanceTimersByTime(2000));
    rerender(<SandboxApp html={html} resetToken={1} />);
    first.dispatchEvent(new Event("load"));
    act(() => vi.advanceTimersByTime(3000));
    const start = screen.getByText("Start");
    start.focus();
    expect(document.activeElement).not.toBe(start);
    act(() => vi.advanceTimersByTime(2000));
    start.focus();
    expect(document.activeElement).toBe(start);
    rerender(<SandboxApp html="" />);
  } finally {
    vi.useRealTimers();
  }
});

it("clears only the iframe timeline when GSAP arrives after the setup timeout", async () => {
  vi.useFakeTimers();
  const frame = document.body.appendChild(document.createElement("iframe"));
  const clearFrame = vi.fn();
  const clearParent = vi.fn();
  vi.stubGlobal("gsap", { globalTimeline: { clear: clearParent } });
  try {
    const doc = frame.contentDocument!;
    const { rerender, unmount } = render(
      <SandboxApp
        visualsReady={new Promise<undefined>(() => {})}
        html="<script data-init>void window.gsap;</script>"
      />,
      { container: doc.body.appendChild(doc.createElement("div")) }
    );
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(doc.querySelector("script[data-init]")).toBeTruthy();
    Object.assign(frame.contentWindow!, {
      gsap: { globalTimeline: { clear: clearFrame } },
    });
    rerender(<SandboxApp html="<p>Next screen</p>" />);
    expect(clearFrame).toHaveBeenCalledOnce();
    unmount();
    render(<SandboxApp html="<p>Parent</p>" />).unmount();
    expect(clearParent).not.toHaveBeenCalled();
  } finally {
    frame.remove();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
