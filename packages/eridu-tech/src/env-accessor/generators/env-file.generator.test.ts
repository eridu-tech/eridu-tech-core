import { testTemplate } from "bingo-testers";
import { describe, expect, test } from "vite-plus/test";

import { envFileGenerator } from "@/env-accessor/generators/_module.js";
import { UnexpectedError } from "@/utilities/impl/core/_module-exports.js";

import type { Creation } from "bingo";

function getGeneratedFile(creation: Partial<Creation>, filePath: string): string | undefined {
    let current: unknown = creation.files;
    for (const segment of filePath.split("/")) {
        if (typeof current !== "object" || current === null) {
            return undefined;
        }
        current = (current as Record<string, unknown>)[segment];
    }
    return typeof current === "string" ? current : undefined;
}

describe("template: envFileGenerator", { tags: ["Core", "Impl", "EnvAccessor"] }, () => {
    test("Should produce an env.ts file with default fields", async () => {
        const creation = await testTemplate(envFileGenerator, { options: {} });
        const content = getGeneratedFile(creation, "env.ts");

        expect(content).toContain('import { EnvAccessor } from "eridu-tech/env-accessor";');
        expect(content).toContain("// Current runtime environment.");
        expect(content).toContain("NODE_ENV: z.string().optional(),");
        expect(content).toContain("PORT: z.string().pipe(z.coerce.number()).default(3000),");
        expect(content).toContain("const sources = [process.env];");
        expect(content).toContain("export const accessor = new EnvAccessor({ schema, sources });");
        expect(content).toContain("await accessor.init();");
    });

    test("Should produce custom fields with defaults optionals booleans and quoted keys", async () => {
        const creation = await testTemplate(envFileGenerator, {
            options: {
                exportName: "env",
                fields: {
                    DATABASE_URL: {
                        type: "string",
                        description: "Database connection string.",
                    },
                    RETRY_COUNT: {
                        type: "number",
                        optional: true,
                    },
                    ENABLE_TRACING: {
                        type: "boolean",
                        defaultValue: false,
                    },
                    "FEATURE-FLAG": {
                        type: "string",
                        optional: true,
                    },
                },
            },
        });
        const content = getGeneratedFile(creation, "env.ts");

        expect(content).toContain("// Database connection string.");
        expect(content).toContain("DATABASE_URL: z.string(),");
        expect(content).toContain("RETRY_COUNT: z.string().pipe(z.coerce.number()).optional(),");
        expect(content).toContain("ENABLE_TRACING: z.stringbool().default(false),");
        expect(content).toContain('"FEATURE-FLAG": z.string().optional(),');
        expect(content).toContain("export const env = new EnvAccessor({ schema, sources });");
        expect(content).toContain("await env.init();");
    });

    test("Should place the env.ts file at the configured nested path", async () => {
        const creation = await testTemplate(envFileGenerator, {
            options: { path: "src/config/env.ts", fields: {} },
        });
        const content = getGeneratedFile(creation, "src/config/env.ts");

        expect(content).toContain("const schema = z.object({});");
    });

    test("Should throw UnexpectedError when export name is not a valid identifier", async () => {
        await expect(
            testTemplate(envFileGenerator, { options: { exportName: "invalid name" } }),
        ).rejects.toThrow(UnexpectedError);
    });

    test("Should throw UnexpectedError when path escapes the target directory", async () => {
        await expect(
            testTemplate(envFileGenerator, { options: { path: "../env.ts" } }),
        ).rejects.toThrow(UnexpectedError);
    });
});
