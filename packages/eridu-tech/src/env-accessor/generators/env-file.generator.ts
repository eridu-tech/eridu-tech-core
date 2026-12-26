import { createTemplate } from "bingo";
import { z } from "zod";

import { UnexpectedError } from "@/utilities/impl/core/_module-exports.js";

const envFieldDefinitionSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("string"),
        optional: z.boolean().optional(),
        defaultValue: z.string().optional(),
        description: z.string().optional(),
    }),
    z.object({
        type: z.literal("number"),
        optional: z.boolean().optional(),
        defaultValue: z.number().optional(),
        description: z.string().optional(),
    }),
    z.object({
        type: z.literal("boolean"),
        optional: z.boolean().optional(),
        defaultValue: z.boolean().optional(),
        description: z.string().optional(),
    }),
]);

/**
 * Definition of an environment field used when generating an `env.ts` file.
 */
export type EnvFieldDefinition = z.infer<typeof envFieldDefinitionSchema>;

/**
 * Options accepted by the {@link envFileGenerator} template.
 */
export type EnvFileGeneratorOptions = {
    /**
     * Field definitions used to build the zod schema.
     */
    readonly fields?: Readonly<Record<string, EnvFieldDefinition>>;

    /**
     * Name of the exported `EnvAccessor` instance. Defaults to `"accessor"`.
     */
    readonly exportName?: string;

    /**
     * Destination path of the generated file. Defaults to `"env.ts"`.
     */
    readonly path?: string;
};

/**
 * Default relative path of the generated env file.
 */
export const DEFAULT_ENV_FILE_PATH = "env.ts";

const DEFAULT_EXPORT_NAME = "accessor";

const DEFAULT_FIELDS: Readonly<Record<string, EnvFieldDefinition>> = {
    NODE_ENV: {
        type: "string",
        optional: true,
        description: "Current runtime environment.",
    },
    PORT: {
        type: "number",
        defaultValue: 3000,
        description: "Port the application listens on.",
    },
};

const IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

const optionsShape = {
    fields: z
        .record(z.string(), envFieldDefinitionSchema)
        .optional()
        .describe("Environment field definitions used to build the zod schema"),
    exportName: z.string().optional().describe("Name of the exported EnvAccessor instance"),
    path: z.string().optional().describe("Destination path of the generated env.ts file"),
};

function formatKey(key: string): string {
    return IDENTIFIER_PATTERN.test(key) ? key : JSON.stringify(key);
}

function formatLiteral(value: string | number | boolean): string {
    return typeof value === "string" ? JSON.stringify(value) : String(value);
}

function formatFieldSchema(field: EnvFieldDefinition): string {
    const base = (() => {
        switch (field.type) {
            case "string":
                return "z.string()";
            case "number":
                return "z.string().pipe(z.coerce.number())";
            case "boolean":
                return "z.stringbool()";
        }
    })();

    if (field.defaultValue !== undefined) {
        return `${base}.default(${formatLiteral(field.defaultValue)})`;
    }
    if (field.optional === true) {
        return `${base}.optional()`;
    }
    return base;
}

function formatFieldLines(key: string, field: EnvFieldDefinition): Array<string> {
    const lines: Array<string> = [];
    if (field.description !== undefined) {
        const description = field.description.replace(/\s+/g, " ").trim();
        if (description.length > 0) {
            lines.push(`    // ${description}`);
        }
    }
    lines.push(`    ${formatKey(key)}: ${formatFieldSchema(field)},`);
    return lines;
}

function renderEnvFile(options: EnvFileGeneratorOptions): string {
    const fields = options.fields ?? DEFAULT_FIELDS;
    const exportName = options.exportName ?? DEFAULT_EXPORT_NAME;

    if (!IDENTIFIER_PATTERN.test(exportName)) {
        throw UnexpectedError.create(
            `Invalid env export name "${exportName}". Use a valid JavaScript identifier.`,
        );
    }

    const fieldLines = Object.entries(fields).flatMap(([key, field]) =>
        formatFieldLines(key, field),
    );
    const schemaBody = fieldLines.length > 0 ? `{\n${fieldLines.join("\n")}\n}` : "{}";

    return [
        'import { EnvAccessor } from "eridu-tech/env-accessor";',
        'import { z } from "zod";',
        "",
        `const schema = z.object(${schemaBody});`,
        "",
        "// Later sources override earlier keys.",
        "const sources = [process.env];",
        "",
        `export const ${exportName} = new EnvAccessor({ schema, sources });`,
        "",
        `await ${exportName}.init();`,
        "",
    ].join("\n");
}

type FileTree = {
    [name: string]: string | FileTree;
};

function createFileTree(filePath: string, contents: string): FileTree {
    const segments = filePath.split(/[\\/]/).filter((segment) => segment.length > 0);
    if (segments.length === 0 || segments.some((segment) => segment === "." || segment === "..")) {
        throw UnexpectedError.create(`Invalid env file path "${filePath}".`);
    }

    const tree: FileTree = {};
    let current = tree;
    for (const segment of segments.slice(0, -1)) {
        const next: FileTree = {};
        current[segment] = next;
        current = next;
    }

    const fileName = segments[segments.length - 1];
    if (fileName !== undefined) {
        current[fileName] = contents;
    }
    return tree;
}

/**
 * Bingo template that generates an `env.ts` file configured for {@link EnvAccessor}.
 *
 * When the `fields` option is omitted, common `NODE_ENV` and `PORT` fields are generated.
 */
export const envFileGenerator = createTemplate({
    about: {
        name: "eridu-env-file",
        description: "Generate an env.ts file for eridu-tech/env-accessor",
    },
    options: optionsShape,
    produce({ options }) {
        const content = renderEnvFile(options);
        return {
            files: createFileTree(options.path ?? DEFAULT_ENV_FILE_PATH, content),
            suggestions: [
                "Import the generated accessor and call init() before reading environment values.",
            ],
        };
    },
});
