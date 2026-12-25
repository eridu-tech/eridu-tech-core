import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ogGenerator } from "../utilities/og-generator";
import { PACKAGE_NAME, PACKAGE_VERSION } from "../utilities/package-json-data";

import type { AstroIntegration } from "astro";

const SOCIAL_CARD_FILENAME = "og-social-card.png";
const SOCIAL_CARD_DESCRIPTION =
    "Write business logic once. Replace infrastructure anytime. The adapter-first backend toolkit for TypeScript with interchangeable components — cache, locks, file storage, event bus, and more.";

export interface OgSocialCardPluginOptions {
    assetsDir?: string;
}

export default function ogSocialCardPlugin(
    options: OgSocialCardPluginOptions = {},
): AstroIntegration {
    const { assetsDir = "og-assets" } = options;

    return {
        name: "og-social-card",
        hooks: {
            "astro:build:done": async ({ dir, logger }) => {
                const outDir = fileURLToPath(dir);
                if (!existsSync(outDir)) return;

                const buffer = await ogGenerator({
                    metadata: {
                        title: `${PACKAGE_NAME} ${PACKAGE_VERSION}`,
                        description: SOCIAL_CARD_DESCRIPTION,
                        routePath: "/",
                        contentTitle: PACKAGE_NAME,
                    },
                    assetsDir,
                });

                const outputPath = path.join(outDir, "img", SOCIAL_CARD_FILENAME);
                await mkdir(path.dirname(outputPath), { recursive: true });
                await writeFile(outputPath, buffer);

                logger.info(`Generated social card at /img/${SOCIAL_CARD_FILENAME}`);
            },
        },
    };
}
