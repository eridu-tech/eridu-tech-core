import { testTemplate } from "bingo-testers";

import type { AnyShape, Creation, InferredObject, Template } from "bingo";

export type WorkspaceFiles = {
    packageJson: string;
    vitestShims: string;
    viteConfig: string;
};

export type WorkspaceFileSettings = {
    exports?: Record<string, string>;
    tags?: Array<{ name: string; description: string }>;
};

const defaultTags = [{ name: "Core", description: "All Core tests" }];

export function createWorkspaceFiles(settings: WorkspaceFileSettings = {}): WorkspaceFiles {
    const exports = {
        "./existing": "./dist/existing.js",
        ...settings.exports,
    };
    const tags = settings.tags ?? defaultTags;

    return {
        packageJson: `${JSON.stringify({ name: "eridu-tech", exports }, null, 4)}\n`,
        vitestShims: [
            'import "vite-plus/test";',
            "",
            "/**",
            " * @internal",
            " */",
            "type Infra =",
            ...tags.map(
                (tag, index) => `    | "${tag.name}"${index === tags.length - 1 ? ";" : ""}`,
            ),
            "",
            'declare module "vitest" {',
            "    /**",
            "     * @internal",
            "     */",
            "    interface TestTags {",
            "        tags: Infra;",
            "    }",
            "}",
            "",
        ].join("\n"),
        viteConfig: [
            'import { defineConfig } from "vite-plus";',
            "",
            "export default defineConfig({",
            "    test: {",
            "        tags: [",
            ...tags.flatMap((tag) => [
                "            {",
                `                name: "${tag.name}",`,
                `                description: "${tag.description}",`,
                "            },",
            ]),
            "        ],",
            "    },",
            "});",
            "",
        ].join("\n"),
    };
}

export function testSetup<OptionsShape extends AnyShape, Refinements>(
    template: Template<OptionsShape, Refinements>,
    options: InferredObject<OptionsShape>,
): Promise<Partial<Creation>> {
    return testTemplate(template, {
        options,
        // bingo-testers omits `mode` from its settings type, but forwards it to produceTemplate.
        ...({ mode: "setup" } as object),
    });
}
