import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const dist = new URL("../../dist/", import.meta.url);

test("ships the Lucide catalog without publishing a module per icon", () => {
  // npm emits a flat tree while pnpm nests Lucide under its virtual store.
  const files = readdirSync(dist, { recursive: true }).filter(
    (file) =>
      file.includes(`node_modules${sep}lucide${sep}`) &&
      /\.(?:js|cjs)$/.test(file)
  );
  assert.ok(files.length > 0, "Expected the bundled Lucide catalog");
  assert.ok(files.length < 100, `Shipped ${files.length} Lucide modules`);
});

test("browser consumers load Lucide separately from both sandbox and toolkit", async () => {
  // Treat the default toolkit as eager too. Every HTML screen loads it.
  const input = ["SandboxApp", "blackboard-vendor"].map((name) =>
    fileURLToPath(new URL(`components/ContentRender/${name}.es.js`, dist))
  );
  const { output } = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      minify: false,
      rollupOptions: { input, preserveEntrySignatures: "strict" },
    },
  });
  const chunks = output.filter((entry) => entry.type === "chunk");
  const icons = chunks.filter((chunk) =>
    chunk.moduleIds.some((id) => id.includes("/node_modules/lucide/"))
  );
  assert.equal(icons.length, 1);
  assert.ok(icons[0].isDynamicEntry);
  assert.ok(!chunks.some((chunk) => chunk.imports.includes(icons[0].fileName)));
});
