import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import IframeSandbox from "./IframeSandbox";

const meta = {
  title: "Components/IframeSandbox",
  component: IframeSandbox,
  parameters: { layout: "fullscreen" },
  args: {
    type: "sandbox",
    hideFullScreen: true,
    disableLoadingOverlay: true,
  },
} satisfies Meta<typeof IframeSandbox>;

export default meta;
type Story = StoryObj<typeof meta>;

const card = (height: number) =>
  `<div data-card style="height:${height}px;background:#eaf2ff;border-radius:16px;padding:24px">A compact lesson card</div>`;

const expectHeight = async (canvas: HTMLElement, height: number) => {
  await waitFor(
    () => {
      const container = canvas.querySelector<HTMLElement>(
        ".content-render-iframe-sandbox"
      );
      expect(container).not.toBeNull();
      expect(container!.getBoundingClientRect().height).toBeCloseTo(height, 0);
    },
    { timeout: 5000 }
  );
};

export const CompactCard: Story = {
  args: { content: card(240) },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
      <p>Following lesson text stays directly below the card.</p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 240);
    const iframe = canvasElement.querySelector("iframe")!;
    expect(
      iframe
        .contentDocument!.querySelector("[data-card]")!
        .getBoundingClientRect().top
    ).toBe(0);
  },
};

export const ShortContentFullscreenControl: Story = {
  args: { content: '<div style="height:1px"></div>', hideFullScreen: false },
  render: function Render(args) {
    const [hideFullScreen, setHideFullScreen] = useState(false);
    return (
      <div style={{ width: 1000 }}>
        <button onClick={() => setHideFullScreen((hidden) => !hidden)}>
          Toggle fullscreen control
        </button>
        <IframeSandbox {...args} hideFullScreen={hideFullScreen} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const expectControlFits = async () => {
      await waitFor(() => {
        const host = canvasElement.querySelector<HTMLElement>(
          ".content-render-iframe-sandbox"
        )!;
        const control = host.querySelector("button")!;
        expect(control).not.toBeNull();
        const hostBounds = host.getBoundingClientRect();
        expect(hostBounds.height).toBeGreaterThan(1);
        expect(hostBounds.bottom).toBeGreaterThanOrEqual(
          control.getBoundingClientRect().bottom
        );
      });
    };
    await expectControlFits();
    const iframe = canvasElement.querySelector("iframe")!;
    const toggle = canvasElement.querySelector("button")!;
    await userEvent.click(toggle);
    await expectHeight(canvasElement, 1);
    await userEvent.click(toggle);
    await expectControlFits();
    expect(canvasElement.querySelector("iframe")).toBe(iframe);
  },
};

export const GrowingAndShrinkingContent: Story = {
  args: { content: card(240) },
  render: function Render(args) {
    const [width, setWidth] = useState(1000);
    const [height, setHeight] = useState(240);
    return (
      <div>
        <button onClick={() => setHeight(900)}>Expand card</button>
        <button onClick={() => setHeight(80)}>Collapse card</button>
        <button onClick={() => setWidth(360)}>Mobile width</button>
        <button onClick={() => setWidth(1000)}>Desktop width</button>
        <div style={{ width }}>
          <IframeSandbox {...args} content={card(height)} />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 240);
    const iframe = canvasElement.querySelector("iframe")!;
    const documentBefore = iframe.contentDocument;
    const click = (label: string) =>
      userEvent.click(
        Array.from(canvasElement.querySelectorAll("button")).find(
          (button) => button.textContent === label
        )!
      );
    await click("Expand card");
    await expectHeight(canvasElement, 900);
    await click("Collapse card");
    await expectHeight(canvasElement, 80);
    await click("Mobile width");
    await expectHeight(canvasElement, 80);
    await click("Desktop width");
    await expectHeight(canvasElement, 80);
    expect(canvasElement.querySelector("iframe")).toBe(iframe);
    expect(iframe.contentDocument).toBe(documentBefore);
  },
};

export const ViewportSizedContent: Story = {
  args: {
    content:
      '<div data-card style="height:100vh;background:#eaf2ff">An intentionally full-height diagram</div>',
  },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 563);
    const iframe = canvasElement.querySelector("iframe")!;
    expect(
      iframe
        .contentDocument!.querySelector("[data-card]")!
        .getBoundingClientRect().height
    ).toBe(563);
  },
};

export const FixedPositionedContent: Story = {
  args: {
    content:
      '<div data-card style="position:fixed;top:0;left:0;width:100%;height:240px;background:#eaf2ff">A fixed-position lesson card</div>',
  },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 240);
  },
};

export const FixedViewportControls: Story = {
  args: {
    content:
      '<div style="height:240px;background:#eaf2ff">Lesson content</div><button data-card style="position:fixed;bottom:0;left:0;height:32px">Bottom control</button>',
  },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 563);
    const iframe = canvasElement.querySelector("iframe")!;
    expect(
      iframe
        .contentDocument!.querySelector("[data-card]")!
        .getBoundingClientRect().bottom
    ).toBe(563);
  },
};

export const ViewportRelativeTypography: Story = {
  args: {
    content:
      '<div data-card style="height:50vmin;background:#eaf2ff">Viewport-relative dimensions retain their layout reference.</div>',
  },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 282);
    const iframe = canvasElement.querySelector("iframe")!;
    expect(
      iframe
        .contentDocument!.querySelector("[data-card]")!
        .getBoundingClientRect().height
    ).toBe(281.5);
    // A subsequent measurement must not shrink the viewport and its vmin units.
    iframe
      .contentDocument!.querySelector("[data-card]")!
      .setAttribute("class", "remeasure");
    await expectHeight(canvasElement, 282);
  },
};

export const InnerScrollingContent: Story = {
  args: {
    content:
      '<div style="height:100vh;overflow-y:auto"><div data-card style="height:900px;background:#eaf2ff">The complete tall content must remain visible.</div></div>',
  },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 900);
    const iframe = canvasElement.querySelector("iframe")!;
    const element = iframe.contentDocument!.querySelector("[data-card]")!;
    expect(element.getBoundingClientRect().bottom).toBe(900);
    expect(iframe.getBoundingClientRect().height).toBeGreaterThanOrEqual(900);
  },
};

export const LateImageAndDomChanges: Story = {
  args: {
    content:
      '<div data-card><img alt="Delayed diagram" style="display:block;width:400px" /></div>',
  },
  render: (args) => (
    <div style={{ width: 1000 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const iframe = await waitFor(() => {
      const frame = canvasElement.querySelector("iframe");
      expect(frame?.contentDocument?.querySelector("img")).not.toBeNull();
      return frame!;
    });
    const image = iframe.contentDocument!.querySelector("img")!;
    image.src =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="lightblue"/></svg>'
      );
    await expectHeight(canvasElement, 300);
    // Script-driven DOM changes also resize in both directions without remounts.
    const cardElement =
      iframe.contentDocument!.querySelector<HTMLElement>("[data-card]")!;
    cardElement.style.height = "700px";
    await expectHeight(canvasElement, 700);
    cardElement.style.height = "auto";
    await expectHeight(canvasElement, 300);
    expect(canvasElement.querySelector("iframe")).toBe(iframe);
  },
};

const lessonStreamChunks = [
  "<style>[data-check-answer] { color: darkblue; }</style>",
  "<p data-first-detail>First lesson detail</p>",
  "<p data-extra-detail>More lesson content</p><script data-answer-handler>",
  `document.querySelector("[data-check-answer]").addEventListener("click", () => {
    document.querySelector("[data-answer-result]").textContent = "Answer checked";
  });`,
  "</script>",
];

export const StreamedLessonPreparation: Story = {
  args: {
    content:
      '<p data-introduction>Lesson introduction</p><button type="button" data-check-answer>Check answer</button><output data-answer-result></output>',
    disableLoadingOverlay: false,
    locale: "zh-CN",
  },
  render: function Render(args) {
    const [chunkCount, setChunkCount] = useState(0);
    const isReceiving =
      chunkCount > 0 && chunkCount < lessonStreamChunks.length;

    useEffect(() => {
      if (!isReceiving) return;
      // This gap used to be long enough for the overlay to unmount between chunks.
      const interval = window.setInterval(() => {
        setChunkCount((count) =>
          Math.min(count + 1, lessonStreamChunks.length)
        );
      }, 270);
      return () => window.clearInterval(interval);
    }, [isReceiving]);

    return (
      <div>
        <button
          type="button"
          disabled={isReceiving}
          onClick={() => setChunkCount(1)}
        >
          Stream lesson content
        </button>
        <IframeSandbox
          {...args}
          content={
            args.content + lessonStreamChunks.slice(0, chunkCount).join("")
          }
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const doc = await waitFor(() => {
      const frame = canvasElement.querySelector("iframe");
      expect(
        frame?.contentDocument?.querySelector("[data-introduction]")
      ).toBeVisible();
      return frame!.contentDocument!;
    });
    const status = () => doc.querySelector('[role="status"]');
    const answerButton = () =>
      doc.querySelector<HTMLButtonElement>("[data-check-answer]")!;
    const pointerEvents = () =>
      doc.defaultView!.getComputedStyle(answerButton()).pointerEvents;

    expect(status()).toBeNull();
    await userEvent.click(canvasElement.querySelector("button")!);
    const overlay = await waitFor(() => {
      const currentStatus = status();
      expect(within(currentStatus!).getByText("生成幻灯片…")).toBeVisible();
      expect(pointerEvents()).toBe("none");
      return currentStatus!;
    });
    expect(overlay.querySelector("svg")).not.toBeNull();

    await waitFor(() => {
      expect(doc.querySelector("[data-first-detail]")).toBeVisible();
    });
    expect(status()).toBe(overlay);

    await waitFor(() => {
      expect(doc.querySelector("[data-extra-detail]")).toBeVisible();
      expect(within(status()!).getByText("生成幻灯片…")).toBeVisible();
    });
    expect(status()).toBe(overlay);
    expect(pointerEvents()).toBe("none");
    expect(doc.querySelector("script[data-answer-handler]")).toBeNull();

    await waitFor(() => {
      expect(doc.querySelector("script[data-answer-handler]")).not.toBeNull();
    });
    expect(status()).toBe(overlay);

    await waitFor(() => {
      expect(pointerEvents()).toBe("auto");
      expect(status()).toBeNull();
    });
    // Check the handler without leaving focus inside the iframe during teardown.
    answerButton().click();
    expect(doc.querySelector("[data-answer-result]")).toHaveTextContent(
      "Answer checked"
    );
  },
};

export const BlackboardKeepsItsViewport: Story = {
  args: { mode: "blackboard", content: card(240) },
  render: (args) => (
    <div style={{ width: 1000, height: 600 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 240);
    const iframe = canvasElement.querySelector("iframe")!;
    expect(iframe.getBoundingClientRect().height).toBe(240);
  },
};

export const ScaledBlackboardKeepsHostHeight: Story = {
  args: { mode: "blackboard", enableScaling: true, content: card(240) },
  render: (args) => (
    <div style={{ width: 1000, height: 600 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 600);
    const iframe = canvasElement.querySelector("iframe")!;
    await waitFor(() => {
      expect(
        iframe.contentDocument?.querySelector("[data-card]")
      ).not.toBeNull();
    });
    expect(iframe.getBoundingClientRect().height).toBe(600);
  },
};

export const AuthoredSpacingAndStyles: Story = {
  args: {
    content:
      '<style>body { background: rgb(255, 0, 0); } .host-sentinel { color: rgb(255, 0, 0); }</style><div data-card style="height:240px;margin:20px 0;background:#eaf2ff">Authored margins remain part of the content.</div>',
  },
  render: (args) => (
    <div style={{ width: 1000, color: "rgb(0, 0, 255)" }}>
      <p className="host-sentinel">Host document</p>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectHeight(canvasElement, 280);
    const iframe = canvasElement.querySelector("iframe")!;
    expect(
      iframe
        .contentDocument!.querySelector("[data-card]")!
        .getBoundingClientRect().top
    ).toBe(20);
    expect(
      getComputedStyle(canvasElement.querySelector(".host-sentinel")!).color
    ).toBe("rgb(0, 0, 255)");
    expect(iframe.sandbox.value).toBe(
      "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    );
  },
};

// Matches the generated lesson layout: a full-screen minimum around a compact
// title and wrapping cards, with viewport-relative typography and outer padding.
export const ViewportMinimumLessonCards: Story = {
  args: {
    content: `<div data-shell style="width:100%;min-height:100vh;overflow-x:hidden;overflow-y:auto;display:flex;flex-direction:column;align-items:center;padding:1em;font-size:clamp(12px,calc(100vw/48),3vh)">
      <div data-cards style="width:100%;max-width:62em;display:flex;flex-direction:column;gap:1.2em">
        <div style="text-align:center;font-size:2.5em;font-weight:700;color:#0F63EE">Your choices</div>
        <div style="display:flex;gap:1.2em;flex-wrap:wrap;justify-content:center">
          ${["AI is a tool", "Every AI product needs learning", "Building AI products takes experts"].map((text) => `<div style="flex:1 1 16em;min-width:14em;background:#0F63EE;border-radius:1em;padding:1.5em;color:white"><div style="font-size:1.5em;font-weight:600">${text}</div><div style="margin-top:.8em">Agreed</div></div>`).join("")}
        </div>
      </div>
    </div>`,
  },
  render: function Render(args) {
    const [width, setWidth] = useState(1000);
    return (
      <div>
        <button onClick={() => setWidth(360)}>Narrow lesson</button>
        <button onClick={() => setWidth(1000)}>Wide lesson</button>
        <div style={{ width }}>
          <IframeSandbox {...args} />
          <p data-following>Following lesson text</p>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const iframe = canvasElement.querySelector("iframe")!;
    const expectFits = async () => {
      await waitFor(
        () => {
          const doc = iframe.contentDocument!;
          const shell = doc.querySelector<HTMLElement>("[data-shell]")!;
          const cards = doc.querySelector<HTMLElement>("[data-cards]")!;
          expect(cards).not.toBeNull();
          const padding = Number.parseFloat(
            doc.defaultView!.getComputedStyle(shell).paddingBottom
          );
          const contentBottom = cards.getBoundingClientRect().bottom + padding;
          const host = iframe.parentElement!.getBoundingClientRect();
          expect(host.height).toBeCloseTo(Math.ceil(contentBottom), 0);
          expect(
            canvasElement
              .querySelector("[data-following]")!
              .getBoundingClientRect().top - host.bottom
          ).toBeLessThan(40);
        },
        { timeout: 5000 }
      );
    };
    await expectFits();
    await userEvent.click(
      Array.from(canvasElement.querySelectorAll("button")).find(
        (b) => b.textContent === "Narrow lesson"
      )!
    );
    await expectFits();
    await userEvent.click(
      Array.from(canvasElement.querySelectorAll("button")).find(
        (b) => b.textContent === "Wide lesson"
      )!
    );
    await expectFits();
    const doc = iframe.contentDocument!;
    const shell = doc.querySelector<HTMLElement>("[data-shell]")!;
    const cards = doc.querySelector<HTMLElement>("[data-cards]")!;
    // Scripts can reapply a full-screen minimum after the initial render.
    shell.style.setProperty("min-height", "100dvh", "important");
    cards.style.height = "700px";
    await expectFits();
    cards.style.height = "auto";
    await expectFits();
    expect(shell.style.minHeight).toBe("0px");
  },
};

export const BlackboardPreservesViewportMinimum: Story = {
  args: {
    mode: "blackboard",
    content:
      '<div data-shell style="min-height:100vh;padding:1em"><div style="height:80px">A slide keeps its full-screen minimum.</div></div>',
  },
  render: (args) => (
    <div style={{ width: 1000, height: 600 }}>
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const iframe = canvasElement.querySelector("iframe")!;
      const shell =
        iframe.contentDocument!.querySelector<HTMLElement>("[data-shell]")!;
      expect(shell).not.toBeNull();
      expect(shell.style.minHeight).toBe("100vh");
      expect(shell.getBoundingClientRect().height).toBeGreaterThanOrEqual(
        iframe.getBoundingClientRect().height
      );
    });
  },
};

const visualLesson = `
<div style="background:#f4f8ef; color:#18392f; padding:2em; font:1.2em/1.5 system-ui">
  <div style="font-weight:650"><i data-lucide="book-open"></i> Find a source before answering</div>
  <div style="display:flex;align-items:center;gap:1em;margin:1em 0">
    <span><i data-lucide="library"></i> Query</span>
    <svg viewBox="0 0 130 20" width="25%" style="margin:0" aria-hidden="true">
      <path id="route" d="M4 10 H124 M116 3 L124 10 L116 17" fill="none" stroke="#35786a" stroke-width="3"/>
    </svg>
    <span id="source">Library hours</span>
  </div>
  <p>Today the library closes at <span data-mf-mark="circle">6 PM</span>.</p>
</div>
<script>
  (() => {
    const icon = document.querySelector('i[data-lucide="library"] svg');
    const source = document.getElementById('source');
    if (!icon || !gsap.plugins.drawSVG || !gsap.plugins.motionPath || !gsap.plugins.morphSVG) return;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.from('#route', {drawSVG: 0, duration: 0.6});
    }
    RoughNotation.annotate(source, {type: 'underline', color: '#c25235'}).show();
  })();
</script>`;

const expectVisualLesson = async (canvasElement: HTMLElement) => {
  await waitFor(
    () => {
      const doc = canvasElement.querySelector("iframe")?.contentDocument;
      expect(doc?.querySelectorAll("i[data-lucide] svg")).toHaveLength(2);
      expect(doc?.querySelector("#source + svg path")).not.toBeNull();
      expect(doc?.querySelector("p svg path")).not.toBeNull();
      expect(doc?.querySelector("script[src]")).toBeNull();
      expect(doc?.querySelector("p")?.textContent).toContain("6 PM");
    },
    { timeout: 5000 }
  );
};

export const VisualLesson: Story = {
  args: { content: visualLesson },
  play: ({ canvasElement }) => expectVisualLesson(canvasElement),
};

export const VisualBlackboard: Story = {
  args: { content: visualLesson, mode: "blackboard", enableScaling: true },
  play: ({ canvasElement }) => expectVisualLesson(canvasElement),
};

export const DashedConnectors: Story = {
  args: {
    content: `<svg width="220" height="68" stroke="currentColor" stroke-width="3">
      <g stroke-dasharray="5 3" stroke-dashoffset="2">
        <path id="dashed" data-mf-draw d="M10 14 H210"/>
      </g>
      <path id="solid" data-mf-draw d="M10 46 H210"/>
    </svg>`,
  },
  play: async ({ canvasElement }) => {
    const doc = await waitFor(
      () => {
        const doc = canvasElement.querySelector("iframe")?.contentDocument;
        const solid = doc?.querySelector<SVGPathElement>("#solid");
        expect(solid).toBeTruthy();
        const win = doc!.defaultView as Window & {
          gsap: typeof import("gsap").gsap;
        };
        if (!win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          expect(solid!.style.strokeDasharray).toBeTruthy();
          expect(win.gsap.isTweening(solid!)).toBe(false);
        }
        return doc!;
      },
      { timeout: 5000 }
    );
    const style = doc.defaultView!.getComputedStyle(
      doc.querySelector("#dashed")!
    );
    expect(style.strokeDasharray).toBe("5px, 3px");
    expect(style.strokeDashoffset).toBe("2px");
  },
};

export const VisibleMotion: Story = {
  args: {
    content: `<div style="padding:24px">
      <div data-mf-motion="compare" style="display:flex;gap:12px">
        <div style="background:#d1fae5;padding:18px">First choice</div>
        <div style="background:#dbeafe;padding:18px">Second choice</div>
      </div>
      <div id="track" style="margin:16px 0;width:200px;background:#eee">
        <div data-mf-motion="bar" style="width:40%;height:14px;background:teal"></div>
      </div>
      <button>Next prediction</button>
    </div>
    <script>
      document.querySelector('button').onclick = () => {
        const bar = document.querySelector('#track > div');
        const next = bar.cloneNode();
        next.style.width = '75%';
        bar.replaceWith(next);
      };
    </script>`,
  },
  play: async ({ canvasElement }) => {
    const doc = await waitFor(
      () => {
        const doc = canvasElement.querySelector("iframe")?.contentDocument;
        expect(doc?.querySelector("button")?.onclick).toBeTruthy();
        return doc!;
      },
      { timeout: 5000 }
    );
    const win = doc.defaultView!;
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [first, second] = doc.querySelectorAll<HTMLElement>(
      '[data-mf-motion="compare"] > div'
    );
    const bar = doc.querySelector<HTMLElement>("#track > div")!;
    const bounds = () =>
      [first, second].map((el) => [el.offsetLeft, el.offsetWidth]);
    const layout = bounds();
    if (!reduced) {
      await waitFor(
        () => {
          const a = win.getComputedStyle(first);
          const b = win.getComputedStyle(second);
          // Opposing start poses alone would not prove the stagger is running.
          expect(Number(a.opacity)).toBeGreaterThan(Number(b.opacity) + 0.1);
          expect(Number(a.opacity)).toBeLessThan(1);
          expect(
            first
              .getAnimations()
              .some((effect) => effect.playState === "running")
          ).toBe(true);
        },
        { timeout: 3500 }
      );
    }
    await waitFor(
      () => {
        expect(
          [first, second, bar].flatMap((el) => el.getAnimations())
        ).toHaveLength(0);
        expect(bar.getBoundingClientRect().width).toBeCloseTo(80, 0);
      },
      { timeout: 3500 }
    );
    expect(bounds()).toEqual(layout);
    for (const item of [first, second]) {
      expect(win.getComputedStyle(item).opacity).toBe("1");
      expect(item.getBoundingClientRect().width).toBeCloseTo(
        item.offsetWidth,
        0
      );
    }
    doc.querySelector("button")!.click();
    const next = doc.querySelector<HTMLElement>("#track > div")!;
    expect(next).not.toBe(bar);
    if (!reduced) {
      await waitFor(
        () => {
          const width = next.getBoundingClientRect().width;
          expect(width).toBeGreaterThan(10);
          expect(width).toBeLessThan(140);
        },
        { timeout: 3500 }
      );
    }
    await waitFor(
      () => {
        expect(next.getBoundingClientRect().width).toBeCloseTo(150, 0);
        expect(next.getAnimations()).toHaveLength(0);
      },
      { timeout: 3500 }
    );
  },
};

export const TallSequence: Story = {
  args: {
    content: `<div data-mf-motion="sequence" style="height:32000px;width:1000%">
      <div>First step</div><div>Next step</div>
    </div>`,
  },
  render: (args) => (
    <div data-feed style={{ height: "90vh", overflowY: "auto" }}>
      <div style={{ height: "88vh" }} />
      <IframeSandbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const feed = canvasElement.querySelector<HTMLElement>("[data-feed]")!;
    const item = await waitFor(() => {
      const doc = feed.querySelector("iframe")?.contentDocument;
      const item = doc?.querySelector("[data-mf-motion] > div");
      expect(item).toBeTruthy();
      return item!;
    });
    const win = item.ownerDocument.defaultView!;
    if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    await waitFor(() =>
      expect(item.getAnimations()[0]?.playState).toBe("paused")
    );
    // The first iframe measurement can still leave the feed unscrollable.
    await waitFor(() =>
      expect(feed.scrollHeight).toBeGreaterThan(feed.clientHeight * 2)
    );
    // Give the observer a frame to report the leading edge before scrolling.
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    feed.scrollTop = feed.clientHeight;
    await waitFor(
      () => expect(item.getAnimations()[0]?.playState).toBe("running"),
      { timeout: 2500 }
    );
  },
};

export const ScriptedMotion: Story = {
  args: {
    content: `<div style="padding:24px"><button>Add a word</button></div>
    <script>
      document.querySelector('button').onclick = (event) => {
        const word = document.createElement('strong');
        word.style.display = 'inline-block';
        word.dataset.mfMotion = 'pop';
        word.textContent = 'Next';
        event.target.after(word);
      };
    </script>`,
  },
  play: async ({ canvasElement }) => {
    const doc = await waitFor(() => {
      const doc = canvasElement.querySelector("iframe")?.contentDocument;
      expect(doc?.querySelector("button")?.onclick).toBeTruthy();
      return doc!;
    });
    doc.querySelector("button")!.click();
    const word = doc.querySelector("strong")!;
    const reduced = doc.defaultView!.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!reduced) {
      await waitFor(() => {
        expect(word.getAnimations()[0]?.playState).toBe("running");
      });
    }
    await waitFor(() => expect(word.getAnimations()).toHaveLength(0), {
      timeout: 2500,
    });
    expect(word.textContent).toBe("Next");
  },
};

export const InlineMotion: Story = {
  args: {
    content: `<button onclick="
      const word = document.createElement('strong');
      word.style.display = 'inline-block';
      word.dataset.mfMotion = 'pop';
      word.textContent = 'Next';
      this.after(word);
    ">Add a word</button>`,
  },
  play: ScriptedMotion.play,
};

export const LessonControlState: Story = {
  args: {
    content: `<article onclick="void 0"><a href="#exercise" id="help" onclick="return true">Help</a></article>
      <button id="start" inert>Finish exercise</button>
      <button id="next">Continue</button>
      <script nomodule src="data:text/javascript,void%200"></script>
      <script>
        void window.gsap;
        (() => {
          const start = document.getElementById('start');
          const next = document.getElementById('next');
          const help = document.getElementById('help');
          help.focus();
          help.dataset.focusedDuringSetup = String(document.activeElement === help);
          start.inert = false;
          start.focus();
          start.dataset.focusedDuringSetup = String(document.activeElement === start);
          next.inert = true;
          start.onclick = () => { next.inert = false; };
        })();
      </script>`,
  },
  play: async ({ canvasElement }) => {
    const doc = await waitFor(
      () => {
        const doc = canvasElement.querySelector("iframe")?.contentDocument;
        expect(doc?.getElementById("start")?.onclick).toBeTruthy();
        return doc!;
      },
      { timeout: 5000 }
    );
    const start = doc.getElementById("start")!;
    const next = doc.getElementById("next")!;
    expect(doc.getElementById("help")?.dataset.focusedDuringSetup).toBe("true");
    expect(start.dataset.focusedDuringSetup).toBe("false");
    start.focus();
    expect(doc.activeElement).toBe(start);
    next.focus();
    expect(doc.activeElement).toBe(start);
    start.click();
    next.focus();
    expect(doc.activeElement).toBe(next);
  },
};

export const AuthoredAnimationCleanup: Story = {
  args: {
    content: `<p id="pulse">First screen</p><button>Start another animation</button>
    <script>
      gsap.to('#pulse', {id: 'pulse', opacity: 0.2, duration: 10, repeat: -1});
      document.querySelector('button').onclick = () => {
        gsap.timeline({id: 'later', repeat: -1}).to('#pulse', {x: 40, duration: 10});
      };
    </script>`,
  },
  render: function Render(args) {
    const [content, setContent] = useState(args.content);
    const next = `<p id="next">Next screen</p>
      <script>gsap.to('#next', {id: 'fresh', x: 40, duration: 10});</script>`;
    return (
      <div>
        <button onClick={() => setContent(next)}>Replace screen</button>
        <IframeSandbox {...args} content={content} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const frame = await waitFor(
      () => {
        const frame = canvasElement.querySelector("iframe");
        expect(
          frame?.contentDocument?.querySelector("button")?.onclick
        ).toBeTruthy();
        return frame!;
      },
      { timeout: 5000 }
    );
    const { gsap } = frame.contentWindow as Window & {
      gsap: typeof import("gsap").gsap;
    };
    frame.contentDocument!.querySelector("button")!.click();
    await waitFor(() => {
      expect(gsap.getById("pulse")?.isActive()).toBe(true);
      expect(gsap.getById("later")?.isActive()).toBe(true);
    });
    await userEvent.click(canvasElement.querySelector("button")!);
    await waitFor(() => {
      expect(gsap.getById("fresh")?.isActive()).toBe(true);
    });
    expect(canvasElement.querySelector("iframe")).toBe(frame);
    expect(Boolean(gsap.getById("pulse"))).toBe(false);
    expect(Boolean(gsap.getById("later"))).toBe(false);
  },
};
