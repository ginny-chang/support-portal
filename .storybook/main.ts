import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  viteFinal: async (config) => ({
    ...config,
    base: process.env.STORYBOOK_BASE ?? config.base,
  }),
};

export default config;
