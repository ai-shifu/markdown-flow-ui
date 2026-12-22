import assert from "node:assert/strict";
import { test } from "node:test";

const packageRoot = new URL("../../", import.meta.url);

const rawTree = (html) => ({
  type: "root",
  children: [{ type: "raw", value: html }],
});

for (const format of ["es.js", "cjs"]) {
  test(`${format} bundled rehype-raw tolerates unpaired surrogates`, async () => {
    const entry = new URL(
      `dist/node_modules/rehype-raw/lib/index.${format}`,
      packageRoot
    );
    const module = await import(entry.href);
    const rehypeRaw =
      format === "cjs" ? module.default.default : module.default;
    const transform = rehypeRaw();

    const normal = transform(rawTree("<strong>中文 &amp; 🚀</strong>"));
    assert.equal(normal.children[0].tagName, "strong");
    assert.equal(normal.children[0].children[0].value, "中文 & 🚀");

    // CVE-2026-133245: malformed surrogate pairs must not throw.
    const malformed = transform(rawTree("<strong>\udc00\udc00</strong>"));
    assert.equal(malformed.children[0].tagName, "strong");
    assert.equal(malformed.children[0].children[0].type, "text");
  });
}
