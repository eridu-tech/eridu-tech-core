import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { cancel, intro, isCancel, log, outro, text } from "@clack/prompts";
import { runTemplate } from "bingo";

import { flattenFileTree, type FileTree } from "./files.ts";
import { defaultComponentName, normalizeInput, resolveComponentName } from "./naming.ts";

import type { GeneratorKind } from "./naming.ts";
import type { EriduTemplate } from "./template.ts";

const cliOptions = {
    module: { type: "string" },
    name: { type: "string" },
    interactive: { type: "boolean" },
    "no-interactive": { type: "boolean" },
    mode: { type: "string" },
    offline: { type: "boolean" },
    "skip-requests": { type: "boolean" },
    "skip-files": { type: "boolean" },
    "skip-scripts": { type: "boolean" },
    help: { type: "boolean" },
    h: { type: "boolean" },
    version: { type: "boolean" },
} as const;

type ParsedValues = Record<string, unknown>;

class CancelledError extends Error {}

function readString(values: ParsedValues, key: string): string | undefined {
    const value = values[key];
    return typeof value === "string" ? value : undefined;
}

function readFileIfExists(filePath: string): string | undefined {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : undefined;
}

function readRequiredFile(filePath: string, label: string): string {
    if (!fs.existsSync(filePath)) {
        throw new Error(`Missing ${label}: ${filePath}`);
    }
    return fs.readFileSync(filePath, "utf8");
}

function findWorkspaceRoot(startDir: string): string | undefined {
    let current = path.resolve(startDir);
    while (true) {
        if (fs.existsSync(path.join(current, "packages", "eridu-tech", "package.json"))) {
            return current;
        }
        const parent = path.dirname(current);
        if (parent === current) {
            return undefined;
        }
        current = parent;
    }
}

function kindLabel(kind: GeneratorKind): string {
    switch (kind) {
        case "module":
            return "a new module (contracts and impl/core)";
        case "contracts":
            return "contract files (contract and type)";
        case "errors":
            return "error files";
        case "core":
            return "an impl/core component";
        case "adapter":
            return "an impl/adapters/<name>-adapter";
        case "middleware":
            return "an impl/middlewares component";
        case "plugin":
            return "an impl/plugins component";
        case "test-utility":
            return "an impl/test-utilities test suite";
    }
}

function usage(kind: GeneratorKind): string {
    const command = `vp create eridu-${kind}`;
    const defaultName = defaultComponentName(kind, "<module>");
    return [
        `Usage: ${command} [--no-interactive] -- [OPTIONS]`,
        "",
        `Scaffolds ${kindLabel(kind)} in packages/eridu-tech.`,
        "",
        "Options:",
        "  --module <name>   Module folder name (kebab-case)",
        `  --name <name>     Component name (kebab-case, default: ${defaultName})`,
        "  --no-interactive  Skip interactive prompts",
        "  --help            Show this help",
        "",
        "Examples:",
        `  ${command} --no-interactive -- --module payments`,
        `  ${command} --no-interactive -- --module payments --name redis`,
        "",
    ].join("\n");
}

function moduleNamePrompt(kind: GeneratorKind): string {
    return kind === "module" ? "New module name (kebab-case)" : "Module name (kebab-case)";
}

function componentNamePrompt(kind: GeneratorKind, moduleName: string): string {
    switch (kind) {
        case "module":
            return `Core component name (default "${moduleName}")`;
        case "contracts":
            return `Contract name (default "${moduleName}")`;
        case "errors":
            return `Error name (default "${moduleName}")`;
        case "core":
            return `Core component name (default "${moduleName}")`;
        case "adapter":
            return `Adapter name without "-adapter" (default "${moduleName}")`;
        case "middleware":
            return `Middleware name (default "with-${moduleName}")`;
        case "plugin":
            return `Plugin name (default "with-${moduleName}")`;
        case "test-utility":
            return `Test utility name without ".test-suite.ts" (default "${moduleName}")`;
    }
}

function validateWith(action: () => unknown): string | undefined {
    try {
        action();
        return undefined;
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }
}

async function askText(options: {
    message: string;
    placeholder?: string;
    defaultValue?: string;
    validate?: (value: string | undefined) => string | undefined;
}): Promise<string> {
    const result = await text({
        message: options.message,
        ...(options.placeholder !== undefined ? { placeholder: options.placeholder } : {}),
        ...(options.defaultValue !== undefined ? { defaultValue: options.defaultValue } : {}),
        ...(options.validate !== undefined ? { validate: options.validate } : {}),
    });
    if (isCancel(result)) {
        throw new CancelledError();
    }
    return result;
}

async function promptForTarget(
    kind: GeneratorKind,
    providedModule: string | undefined,
    providedName: string | undefined,
): Promise<{ moduleName: string; componentName: string }> {
    intro(`eridu-tech ${kind} generator`);

    const moduleInput =
        providedModule ??
        (await askText({
            message: moduleNamePrompt(kind),
            placeholder: "e.g. payments",
            validate: (value) => validateWith(() => normalizeInput(value ?? "", "module name")),
        }));
    const moduleName = normalizeInput(moduleInput, "module name");

    const defaultName = defaultComponentName(kind, moduleName);
    const nameInput =
        providedName ??
        (await askText({
            message: componentNamePrompt(kind, moduleName),
            placeholder: defaultName,
            defaultValue: defaultName,
            validate: (value) =>
                validateWith(() => resolveComponentName(kind, moduleName, value ?? undefined)),
        }));
    const componentName = resolveComponentName(kind, moduleName, nameInput);

    return { moduleName, componentName };
}

function getModuleDir(packageDir: string, moduleName: string): string {
    return path.join(packageDir, "src", moduleName);
}

function getGroupExportsPath(
    packageDir: string,
    kind: GeneratorKind,
    moduleName: string,
): string | undefined {
    const moduleDir = getModuleDir(packageDir, moduleName);
    switch (kind) {
        case "contracts":
        case "errors":
            return path.join(moduleDir, "contracts", "_module-exports.ts");
        case "core":
            return path.join(moduleDir, "impl", "core", "_module-exports.ts");
        case "middleware":
            return path.join(moduleDir, "impl", "middlewares", "_module-exports.ts");
        case "plugin":
            return path.join(moduleDir, "impl", "plugins", "_module-exports.ts");
        case "test-utility":
            return path.join(moduleDir, "impl", "test-utilities", "_module-exports.ts");
        default:
            return undefined;
    }
}

function validateTarget(
    packageDir: string,
    kind: GeneratorKind,
    moduleName: string,
    componentName: string,
): void {
    const moduleDir = getModuleDir(packageDir, moduleName);

    if (kind === "module") {
        if (fs.existsSync(moduleDir)) {
            throw new Error(
                `Module "${moduleName}" already exists at packages/eridu-tech/src/${moduleName}. Use eridu-contracts, eridu-errors, eridu-core, eridu-adapter, eridu-middleware, eridu-plugin, or eridu-test-utility to add components to it.`,
            );
        }
        return;
    }

    if (!fs.existsSync(moduleDir)) {
        throw new Error(
            `Module "${moduleName}" does not exist at packages/eridu-tech/src/${moduleName}. Create it first with eridu-module.`,
        );
    }

    const ensureMissing = (targetPath: string) => {
        if (fs.existsSync(targetPath)) {
            throw new Error(`Target already exists: ${path.relative(packageDir, targetPath)}`);
        }
    };

    switch (kind) {
        case "contracts":
            for (const suffix of ["contract", "type"]) {
                ensureMissing(path.join(moduleDir, "contracts", `${componentName}.${suffix}.ts`));
            }
            break;
        case "errors":
            ensureMissing(path.join(moduleDir, "contracts", `${componentName}.errors.ts`));
            break;
        case "core":
            ensureMissing(path.join(moduleDir, "impl", "core", componentName));
            break;
        case "adapter":
            ensureMissing(path.join(moduleDir, "impl", "adapters", `${componentName}-adapter`));
            break;
        case "middleware":
            ensureMissing(path.join(moduleDir, "impl", "middlewares", componentName));
            break;
        case "plugin":
            ensureMissing(path.join(moduleDir, "impl", "plugins", componentName));
            break;
        case "test-utility":
            ensureMissing(
                path.join(moduleDir, "impl", "test-utilities", `${componentName}.test-suite.ts`),
            );
            break;
    }
}

async function run(kind: GeneratorKind, template: EriduTemplate): Promise<number> {
    const parsed = parseArgs({
        args: process.argv.slice(2),
        options: cliOptions,
        strict: false,
        allowPositionals: true,
    });
    const values = parsed.values as ParsedValues;

    if (values["help"] === true || values["h"] === true) {
        console.log(usage(kind));
        return 0;
    }
    if (readString(values, "mode") === "transition") {
        throw new Error(
            "This generator scaffolds files into packages/eridu-tech. Run it without --transition.",
        );
    }

    const envInteractive = process.env["VP_CREATE_INTERACTIVE"];
    const providedModule = readString(values, "module");
    const providedName = readString(values, "name");
    const interactive =
        values["no-interactive"] === true
            ? false
            : values["interactive"] === true
              ? true
              : envInteractive === "1"
                ? true
                : envInteractive === "0"
                  ? false
                  : process.stdin.isTTY === true && providedModule === undefined;

    let moduleName: string;
    let componentName: string;
    if (interactive) {
        const target = await promptForTarget(kind, providedModule, providedName);
        moduleName = target.moduleName;
        componentName = target.componentName;
    } else {
        if (providedModule === undefined) {
            throw new Error(
                `Missing --module. Pass generator options after --, for example: vp create eridu-${kind} --no-interactive -- --module payments`,
            );
        }
        moduleName = normalizeInput(providedModule, "module name");
        componentName = resolveComponentName(kind, moduleName, providedName);
    }

    const rootDir = findWorkspaceRoot(process.cwd());
    if (rootDir === undefined) {
        throw new Error(
            "Could not find packages/eridu-tech. Run this generator from inside the eridu-tech-core workspace.",
        );
    }
    const packageDir = path.join(rootDir, "packages", "eridu-tech");
    validateTarget(packageDir, kind, moduleName, componentName);

    const groupExportsPath = getGroupExportsPath(packageDir, kind, moduleName);
    const groupExports =
        groupExportsPath === undefined ? undefined : readFileIfExists(groupExportsPath);
    const packageJson = readRequiredFile(path.join(packageDir, "package.json"), "package.json");
    const vitestShims = readRequiredFile(
        path.join(packageDir, "vitest.shims.ts"),
        "vitest.shims.ts",
    );
    const viteConfig = readRequiredFile(path.join(packageDir, "vite.config.ts"), "vite.config.ts");

    const directory = path.relative(process.cwd(), packageDir) || ".";
    const creation = await runTemplate(template, {
        directory,
        mode: "setup",
        offline: true,
        options: {
            module: moduleName,
            name: componentName,
            packageJson,
            vitestShims,
            viteConfig,
            groupExports,
        },
        skips: {
            requests: true,
            scripts: true,
        },
    });

    const writtenPaths = flattenFileTree((creation.files ?? {}) as unknown as FileTree)
        .map((filePath) => `packages/eridu-tech/${filePath}`)
        .sort();
    const suggestions = [
        ...(creation.suggestions ?? []),
        "Run: vp -C packages/eridu-tech run module-exports-files-check",
        "Run: vp check",
    ];

    const summary = `Scaffolded ${kind} "${componentName}" in module "${moduleName}".`;
    if (interactive) {
        for (const filePath of writtenPaths) {
            log.success(`Wrote ${filePath}`);
        }
        for (const suggestion of suggestions) {
            log.info(suggestion);
        }
        outro(summary);
    } else {
        console.log(summary);
        for (const filePath of writtenPaths) {
            console.log(`  ${filePath}`);
        }
        for (const suggestion of suggestions) {
            console.log(`  ${suggestion}`);
        }
    }
    return 0;
}

export async function runGeneratorCli(
    template: EriduTemplate,
    kind: GeneratorKind,
): Promise<number> {
    try {
        return await run(kind, template);
    } catch (error) {
        if (error instanceof CancelledError) {
            cancel("Cancelled.");
            return 0;
        }
        throw error;
    }
}
