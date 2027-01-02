import type { StorybookConfig } from "@storybook/nextjs-vite";
import { resolve } from "node:path";

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [
    "@chromatic-com/storybook",
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
  ],
  framework: {
    name: "@storybook/nextjs-vite",
    options: {
      // The root Vite config generates type declarations for the npm package.
      builder: {
        viteConfigPath: resolve(import.meta.dirname, "vite.config.ts"),
      },
    },
  },
  staticDirs: ["../public"],
};
export default config;
