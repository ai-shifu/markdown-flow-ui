// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { renderSandboxIcons } from "./sandbox-icons";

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
  renderSandboxIcons(doc.body);
  renderSandboxIcons(doc.body);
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

it("resolves full-catalog names, numbers and legacy aliases", () => {
  const names = [
    "cloud-rain",
    "mountain-snow",
    "arrow-down-0-1",
    "triangle-alert",
    "triangle-exclamation-point",
  ];
  const root = document.createElement("div");
  root.innerHTML = names
    .map((name) => `<i data-lucide="${name}"></i>`)
    .join("");
  renderSandboxIcons(root);
  expect(root.querySelectorAll("i > svg:not(:empty)")).toHaveLength(
    names.length
  );
  expect(root.children[3].innerHTML).toBe(root.children[4].innerHTML);
});
