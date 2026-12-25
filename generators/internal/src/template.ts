import { createTemplate } from "bingo";
import { z } from "zod";

import {
    addExportLines,
    addPackageExports,
    addTagToViteConfig,
    addTagToVitestShims,
    nestFiles,
    type FlatFiles,
} from "./files.ts";
import { toPascalCase } from "./naming.ts";
import { buildPackageExports, buildScaffold } from "./scaffolds.ts";

import type { GeneratorKind } from "./naming.ts";

const optionsShape = {
    module: z.string().describe("Module folder name in packages/eridu-tech/src"),
    name: z.string().describe("Component name"),
    packageJson: z.string().describe("Contents of packages/eridu-tech/package.json"),
    vitestShims: z.string().describe("Contents of packages/eridu-tech/vitest.shims.ts"),
    viteConfig: z.string().describe("Contents of packages/eridu-tech/vite.config.ts"),
    groupExports: z
        .string()
        .optional()
        .describe("Existing group _module-exports.ts contents, when present"),
};

export type EriduTemplateOptions = {
    module: string;
    name: string;
    packageJson: string;
    vitestShims: string;
    viteConfig: string;
    groupExports?: string;
};

export function createEriduTemplate(kind: GeneratorKind) {
    return createTemplate({
        about: {
            name: `eridu-${kind}`,
            description: `Scaffold ${kind} files in packages/eridu-tech`,
        },
        options: optionsShape,
        produce({ options }) {
            const scaffold = buildScaffold(kind, options.module, options.name);
            const updates: FlatFiles = {};

            if (scaffold.groupExport !== undefined && options.groupExports !== undefined) {
                const merged = addExportLines(options.groupExports, scaffold.groupExport.lines);
                if (merged !== options.groupExports) {
                    updates[scaffold.groupExport.path] = merged;
                }
            }

            const packageJson = addPackageExports(
                options.packageJson,
                buildPackageExports(kind, options.module, options.name),
            );
            if (packageJson !== undefined) {
                updates["package.json"] = packageJson;
            }

            const moduleTag = toPascalCase(options.module);
            const vitestShims = addTagToVitestShims(options.vitestShims, moduleTag);
            if (vitestShims !== undefined) {
                updates["vitest.shims.ts"] = vitestShims;
            }
            const viteConfig = addTagToViteConfig(options.viteConfig, moduleTag, options.module);
            if (viteConfig !== undefined) {
                updates["vite.config.ts"] = viteConfig;
            }

            return {
                files: nestFiles(updates),
                suggestions: scaffold.suggestions,
            };
        },
        setup({ options }) {
            const scaffold = buildScaffold(kind, options.module, options.name);
            const newFiles: FlatFiles = { ...scaffold.newFiles };
            if (scaffold.groupExport !== undefined && options.groupExports === undefined) {
                newFiles[scaffold.groupExport.path] = addExportLines(
                    undefined,
                    scaffold.groupExport.lines,
                );
            }
            return { files: nestFiles(newFiles) };
        },
    });
}

export type EriduTemplate = ReturnType<typeof createEriduTemplate>;
