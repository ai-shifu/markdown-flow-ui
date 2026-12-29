import { createElement as createIcon, icons } from "lucide";

/** Fill decorative placeholders without replacing authored text or modifying other SVGs. */
export function renderSandboxIcons(container: HTMLElement): void {
  container.querySelectorAll("i[data-lucide]:empty").forEach((element) => {
    // Lucide exports PascalCase names, including aliases for older lessons.
    const name = element.getAttribute("data-lucide") ?? "";
    const key = name.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) =>
      letter.toUpperCase()
    );
    if (!Object.prototype.hasOwnProperty.call(icons, key)) return;
    const node = icons[key as keyof typeof icons];
    element.appendChild(
      createIcon(node, {
        "aria-hidden": "true",
        width: "1em",
        height: "1em",
        style: "display:inline-block;vertical-align:-0.125em",
      })
    );
  });
}
