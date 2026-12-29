// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
  document
    .querySelectorAll("script[data-lesson]")
    .forEach((node) => node.remove());
  vi.useRealTimers();
  document.querySelectorAll("iframe").forEach((frame) => frame.remove());
  vi.doUnmock("./sandbox-icons");
  vi.resetModules();
});

const lesson =
  '<i data-lucide="cloud-rain"></i>Rain<script data-lesson></script>';

it("loads icons only on demand and shares the import across active screens", async () => {
  const renderIcons = vi.fn();
  let finish!: () => void;
  const load = vi.fn(async () => {
    await new Promise<void>((resolve) => {
      finish = resolve;
    });
    return { renderSandboxIcons: renderIcons };
  });
  vi.doMock("./sandbox-icons", load);
  const { default: SandboxApp } = await import("./SandboxApp");
  const first = render(
    <SandboxApp
      html='<i data-lucide="brain">Keep</i><span data-mf-mark="circle">Text</span>'
      visualsReady={Promise.resolve(undefined)}
    />
  );
  await vi.dynamicImportSettled();
  expect(load).not.toHaveBeenCalled();

  first.rerender(<SandboxApp html={lesson} />);
  const second = render(<SandboxApp html={lesson} />);
  const removed = render(<SandboxApp html={lesson} />);
  await waitFor(() => expect(load).toHaveBeenCalledOnce());
  expect(document.querySelector("script[data-lesson]")).toBeNull();
  removed.unmount();
  first.rerender(<SandboxApp html="<p>New screen</p>" />);
  await act(async () => {
    finish();
    await vi.dynamicImportSettled();
  });
  expect(renderIcons).toHaveBeenCalledOnce();
  expect(renderIcons).toHaveBeenCalledWith(
    second.container.querySelector(".sandbox-container")
  );
  expect(document.querySelectorAll("script[data-lesson]")).toHaveLength(1);
  first.rerender(<SandboxApp html={lesson} />);
  await waitFor(() => expect(renderIcons).toHaveBeenCalledTimes(2));
  expect(load).toHaveBeenCalledOnce();
});

it("removes annotations created by an icon button's inline handler on replacement", async () => {
  const { prepareSandboxVisuals } = await import("./blackboard-vendor");
  const { default: SandboxApp } = await import("./SandboxApp");
  const show = vi.fn();
  const remove = vi.fn();
  const frame = document.createElement("iframe");
  document.body.appendChild(frame);
  Object.assign(frame.contentWindow!, {
    RoughNotation: { annotate: () => ({ show, remove }) },
  });
  const visualsReady = Promise.resolve(prepareSandboxVisuals);
  const { getByRole, rerender } = render(
    <SandboxApp
      visualsReady={visualsReady}
      html={`<button onclick="RoughNotation.annotate(this, {type:'circle'}).show()"><i data-lucide="brain"></i>Think</button>`}
    />,
    { container: frame.contentDocument!.body }
  );
  const button = getByRole("button", { name: "Think" });
  await waitFor(() => expect(button.querySelector("i svg")).toBeTruthy());
  button.click();
  expect(show).toHaveBeenCalledOnce();
  expect(remove).not.toHaveBeenCalled();

  rerender(<SandboxApp visualsReady={visualsReady} html="<p>Next</p>" />);
  expect(remove).toHaveBeenCalledOnce();
});

it("keeps annotations and scripts available if the icon import fails", async () => {
  vi.doMock("./sandbox-icons", () => {
    throw new Error("Unavailable icons");
  });
  const { default: SandboxApp } = await import("./SandboxApp");
  const prepare = vi.fn(() => vi.fn());
  const { container } = render(
    <SandboxApp
      visualsReady={Promise.resolve(prepare)}
      html={'<span data-mf-mark="circle">Weather</span>' + lesson}
    />
  );
  await waitFor(() =>
    expect(document.querySelector("script[data-lesson]")).toBeTruthy()
  );
  expect(prepare).toHaveBeenCalledOnce();
  expect(container.textContent).toContain("Rain");
  expect(container.querySelector("[data-mf-scripts-pending]")).toBeNull();
});

it("starts a lesson once at the deadline even if icons arrive late", async () => {
  const renderIcons = vi.fn();
  let finish!: () => void;
  const stalled = new Promise<void>((resolve) => {
    finish = resolve;
  });
  vi.doMock("./sandbox-icons", async () => {
    await stalled;
    return { renderSandboxIcons: renderIcons };
  });
  const { default: SandboxApp } = await import("./SandboxApp");
  vi.useFakeTimers();
  const prepare = vi.fn(() => vi.fn());
  const { container } = render(
    <SandboxApp
      visualsReady={Promise.resolve(prepare)}
      html={'<span data-mf-mark="circle">Weather</span>' + lesson}
    />
  );
  expect(document.querySelector("script[data-lesson]")).toBeNull();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  const script = document.querySelector("script[data-lesson]");
  expect(script).toBeTruthy();
  expect(container.querySelector("[data-mf-scripts-pending]")).toBeNull();
  vi.useRealTimers();
  finish();
  await vi.dynamicImportSettled();
  expect(prepare).toHaveBeenCalledOnce();
  expect(renderIcons).not.toHaveBeenCalled();
  expect(document.querySelectorAll("script[data-lesson]")).toHaveLength(1);
  expect(document.querySelector("script[data-lesson]")).toBe(script);
});
