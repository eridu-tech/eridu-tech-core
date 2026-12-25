import type { UserConfig } from "vite-plus";
import { defineConfig } from "vite-plus";

export const viteConfig = {
    resolve: {
        tsconfigPaths: true,
    },
} satisfies UserConfig;

export default defineConfig(viteConfig);
