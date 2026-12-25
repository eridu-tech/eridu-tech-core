import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ogGenerator as defaultOgGenerator } from "../../utilities/og-generator";

import type { OgGenerator, PluginOptions } from "./types";
import type { AstroIntegration } from "astro";

const SKIP_DIRS = new Set(["_astro", "pagefind", "preview_images"]);

const SPECIAL = /[.+^${}()|[\]\\]/g;
const DOUBLE_STAR_PLACEHOLDER = "\uE000";

function matchesPattern(routePath: string, pattern: string): boolean {
    const source = pattern
        .replace(SPECIAL, "\\$&")
        .replace(/\*\*/g, DOUBLE_STAR_PLACEHOLDER)
        .replace(/\*/g, "[^/]*")
        .split(DOUBLE_STAR_PLACEHOLDER)
        .join(".*")
        .replace(/\?/g, "[^/]");
    return new RegExp(`^${source}$`).test(routePath);
}

function decodeHtmlEntities(text: string): string {
    return text
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&#x27;/g, "'")
        .replace(/&apos;/g, "'");
}

function cleanTitle(title: string): string {
    const index = title.lastIndexOf("|");
    return (index === -1 ? title : title.slice(0, index)).trim();
}

function slugOf(routePath: string): string {
    return routePath.replace(/^\/+|\/+$/g, "") || "index";
}

function routePathForHtmlFile(outDir: string, htmlPath: string): string {
    const relative = path.relative(outDir, htmlPath).split(path.sep).join("/");
    if (relative === "index.html") return "/";
    if (relative.endsWith("/index.html")) {
        return "/" + relative.slice(0, -"index.html".length);
    }
    return "/" + relative.slice(0, -".html".length);
}

async function collectHtmlFiles(dir: string, outDir: string): Promise<Array<string>> {
    const entries = await readdir(dir, { withFileTypes: true });
    const files: Array<string> = [];

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (SKIP_DIRS.has(entry.name)) continue;
            files.push(...(await collectHtmlFiles(fullPath, outDir)));
        } else if (entry.isFile() && entry.name.endsWith(".html")) {
            const relative = path.relative(outDir, fullPath).split(path.sep).join("/");
            if (relative === "404.html") continue;
            files.push(fullPath);
        }
    }

    return files;
}

async function extractMetadata(htmlPath: string, routePath: string) {
    const html = await readFile(htmlPath, "utf8");
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descriptionMatch = html.match(
        /<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i,
    );
    const title = cleanTitle(decodeHtmlEntities(titleMatch?.[1]?.trim() ?? "Eridu Tech"));
    const description = decodeHtmlEntities(descriptionMatch?.[1]?.trim() ?? "");
    return { title, description, routePath };
}

async function generateImage(
    metadata: Awaited<ReturnType<typeof extractMetadata>>,
    outputDir: string,
    options: { ogGenerator: OgGenerator; assetsDir: string },
): Promise<void> {
    const buffer = await options.ogGenerator({ metadata, assetsDir: options.assetsDir });
    const filename = `${slugOf(metadata.routePath)}.png`;
    const imagePath = path.join(outputDir, filename);
    await mkdir(path.dirname(imagePath), { recursive: true });
    await writeFile(imagePath, buffer);
}

export default function ogImagesPlugin(options: PluginOptions = {}): AstroIntegration {
    const {
        ogGenerator = defaultOgGenerator,
        assetsDir = "og-assets",
        outputDir = "preview_images",
        exclude = [],
    } = options;

    return {
        name: "og-images",
        hooks: {
            "astro:build:done": async ({ dir, logger }) => {
                if (process.env["OG_IMAGES"] === "false") return;
                const outDir = fileURLToPath(dir);
                const previewDir = path.join(outDir, outputDir);
                if (!existsSync(outDir)) return;

                const htmlFiles = await collectHtmlFiles(outDir, outDir);
                const pages = htmlFiles.filter((htmlPath) => {
                    const routePath = routePathForHtmlFile(outDir, htmlPath);
                    return !exclude.some((pattern) => matchesPattern(routePath, pattern));
                });
                logger.info(`Generating Open Graph images for ${String(pages.length)} pages...`);

                let generated = 0;
                for (const htmlPath of pages) {
                    const routePath = routePathForHtmlFile(outDir, htmlPath);
                    try {
                        const metadata = await extractMetadata(htmlPath, routePath);
                        await generateImage(metadata, previewDir, { ogGenerator, assetsDir });
                        generated += 1;
                    } catch (error) {
                        logger.warn(
                            `Failed to generate OG image for ${routePath}: ${String(error)}`,
                        );
                    }
                }

                logger.info(`Generated ${String(generated)} Open Graph images.`);
            },
        },
    };
}

export { defaultOgGenerator };
export type { OgGenerator, OgGeneratorParams, PluginOptions } from "./types.js";
