import { addExportLines, type FlatFiles } from "./files.ts";
import { toCamelCase, toPascalCase } from "./naming.ts";

import type { GeneratorKind } from "./naming.ts";

export type GroupExport = {
    path: string;
    lines: Array<string>;
};

export type ScaffoldOutput = {
    newFiles: FlatFiles;
    groupExport?: GroupExport;
    suggestions?: Array<string>;
};

function contractTypeContents(name: string): string {
    const pascal = toPascalCase(name);
    return `/**
 * Identifier type for ${name}.
 */
export type ${pascal}Id = string;
`;
}

function contractContents(moduleName: string, name: string): string {
    const pascal = toPascalCase(name);
    return `import type { ${pascal}Id } from "@/${moduleName}/contracts/${name}.type.js";

/**
 * Contract for ${name}.
 */
export type I${pascal} = {
    readonly id: ${pascal}Id;
};
`;
}

function errorsContents(name: string): string {
    const pascal = toPascalCase(name);
    return `/**
 * Error thrown when a ${name} operation fails.
 */
export class ${pascal}Error extends Error {
    static create(message: string, cause?: unknown): ${pascal}Error {
        return new ${pascal}Error(message, cause);
    }

    /**
     * Note: Do not instantiate \`${pascal}Error\` directly via the constructor. Use the static \`create()\` factory method instead.
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = ${pascal}Error.name;
    }
}
`;
}

function coreContractClassContents(moduleName: string, componentName: string): string {
    const modulePascal = toPascalCase(moduleName);
    const componentPascal = toPascalCase(componentName);
    return `import type { I${modulePascal}, ${modulePascal}Id } from "@/${moduleName}/contracts/_module-exports.js";

/**
 * Core implementation of the ${moduleName} module.
 */
export class ${componentPascal} implements I${modulePascal} {
    readonly id: ${modulePascal}Id;

    constructor(id: ${modulePascal}Id) {
        this.id = id;
    }
}
`;
}

function coreClassContents(name: string): string {
    const pascal = toPascalCase(name);
    return `/**
 * Core component for ${name}.
 */
export class ${pascal} {
    readonly id: string;

    constructor(id: string) {
        this.id = id;
    }
}
`;
}

function coreTestContents(moduleName: string, componentName: string): string {
    const componentPascal = toPascalCase(componentName);
    const moduleTag = toPascalCase(moduleName);
    return `import { describe, expect, test } from "vite-plus/test";
import { ${componentPascal} } from "@/${moduleName}/impl/core/${componentName}/_module.js";

describe("class: ${componentPascal}", { tags: ["Core", "Impl", "${moduleTag}"] }, () => {
    test("Should expose the configured id", () => {
        const id = "test-id";
        const instance = new ${componentPascal}(id);

        expect(instance.id).toBe(id);
    });
});
`;
}

function adapterClassContents(name: string): string {
    const pascal = toPascalCase(name);
    return `/**
 * Adapter implementation for ${name}.
 */
export class ${pascal}Adapter {
    readonly id: string;

    constructor(id: string) {
        this.id = id;
    }
}
`;
}

function adapterTestContents(moduleName: string, name: string): string {
    const pascal = toPascalCase(name);
    const moduleTag = toPascalCase(moduleName);
    return `import { describe, expect, test } from "vite-plus/test";
import { ${pascal}Adapter } from "@/${moduleName}/impl/adapters/${name}-adapter/_module-exports.js";

describe("class: ${pascal}Adapter", { tags: ["Adapters", "Impl", "${moduleTag}"] }, () => {
    test("Should expose the configured id", () => {
        const id = "test-id";
        const adapter = new ${pascal}Adapter(id);

        expect(adapter.id).toBe(id);
    });
});
`;
}

function middlewareContents(name: string): string {
    const camel = toCamelCase(name);
    return `import { defineMiddleware } from "@/middleware/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Middleware that forwards each call to the next handler.
 */
export const ${camel}: MiddlewareFn = defineMiddleware(({ args, next }) => {
    return next(args);
});
`;
}

function middlewareTestContents(moduleName: string, name: string): string {
    const camel = toCamelCase(name);
    const moduleTag = toPascalCase(moduleName);
    return `import { describe, expect, test, vi } from "vite-plus/test";
import { ${camel} } from "@/${moduleName}/impl/middlewares/${name}/_module.js";

describe("function: ${camel}", { tags: ["Middlewares", "Impl", "${moduleTag}"] }, () => {
    test("Should forward the arguments to the next handler", () => {
        const next = vi.fn<(args?: Array<unknown>) => unknown>().mockReturnValue("result");

        const result = ${camel}({
            args: ["value"],
            next,
            name: "target",
        });

        expect(next).toHaveBeenCalledWith(["value"]);
        expect(result).toBe("result");
    });
});
`;
}

function pluginContents(moduleName: string, name: string): string {
    const camel = toCamelCase(name);
    return `import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin for the ${moduleName} module.
 */
export function ${camel}(): PluginFn<object> {
    return () => {
        // TODO: implement the plugin.
    };
}
`;
}

function pluginTestContents(moduleName: string, name: string): string {
    const camel = toCamelCase(name);
    const moduleTag = toPascalCase(moduleName);
    return `import { describe, expect, test } from "vite-plus/test";
import { ${camel} } from "@/${moduleName}/impl/plugins/${name}/_module.js";

describe("function: ${camel}", { tags: ["Plugins", "Impl", "${moduleTag}"] }, () => {
    test("Should return a plugin function", () => {
        expect(typeof ${camel}()).toBe("function");
    });
});
`;
}

function testSuiteContents(moduleName: string, name: string): string {
    const pascal = toPascalCase(name);
    const camel = toCamelCase(name);
    return `import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

export type ${pascal}TestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    createInstance: () => unknown;
};

/**
 * Reusable test suite for ${moduleName}.
 */
export function ${camel}TestSuite(settings: ${pascal}TestSuiteSettings): void {
    const { expect, test, describe, createInstance } = settings;

    describe("${name} tests:", () => {
        test("Should create an instance", () => {
            expect(createInstance()).toBeDefined();
        });
    });
}
`;
}

function buildModuleScaffold(moduleName: string, componentName: string): ScaffoldOutput {
    const modulePascal = toPascalCase(moduleName);
    const componentPascal = toPascalCase(componentName);
    const contractsDir = `src/${moduleName}/contracts`;
    const coreDir = `src/${moduleName}/impl/core/${componentName}`;

    const contractExport = `export type * from "@/${moduleName}/contracts/${moduleName}.contract.js";`;
    const typeExport = `export type * from "@/${moduleName}/contracts/${moduleName}.type.js";`;
    const errorsExport = `export * from "@/${moduleName}/contracts/${moduleName}.errors.js";`;
    const coreExport = `export * from "@/${moduleName}/impl/core/${componentName}/_module.js";`;

    return {
        newFiles: {
            [`${contractsDir}/${moduleName}.contract.ts`]: contractContents(moduleName, moduleName),
            [`${contractsDir}/${moduleName}.type.ts`]: contractTypeContents(moduleName),
            [`${contractsDir}/${moduleName}.errors.ts`]: errorsContents(moduleName),
            [`${contractsDir}/_module-exports.ts`]: addExportLines(undefined, [
                contractExport,
                typeExport,
                errorsExport,
            ]),
            [`${coreDir}/${componentName}.ts`]: coreContractClassContents(
                moduleName,
                componentName,
            ),
            [`${coreDir}/${componentName}.test.ts`]: coreTestContents(moduleName, componentName),
            [`${coreDir}/_module.ts`]: `export * from "@/${moduleName}/impl/core/${componentName}/${componentName}.js";\n`,
            [`src/${moduleName}/impl/core/_module-exports.ts`]: addExportLines(undefined, [
                coreExport,
            ]),
        },
        suggestions: [
            `Core component: ${componentPascal} implements I${modulePascal}.`,
            `Run the tests: vp -C packages/eridu-tech test src/${moduleName}/impl/core/${componentName}/${componentName}.test.ts`,
        ],
    };
}

function buildContractsScaffold(moduleName: string, name: string): ScaffoldOutput {
    const contractsDir = `src/${moduleName}/contracts`;
    return {
        newFiles: {
            [`${contractsDir}/${name}.contract.ts`]: contractContents(moduleName, name),
            [`${contractsDir}/${name}.type.ts`]: contractTypeContents(name),
        },
        groupExport: {
            path: `${contractsDir}/_module-exports.ts`,
            lines: [
                `export type * from "@/${moduleName}/contracts/${name}.contract.js";`,
                `export type * from "@/${moduleName}/contracts/${name}.type.js";`,
            ],
        },
    };
}

function buildErrorsScaffold(moduleName: string, name: string): ScaffoldOutput {
    const contractsDir = `src/${moduleName}/contracts`;
    return {
        newFiles: {
            [`${contractsDir}/${name}.errors.ts`]: errorsContents(name),
        },
        groupExport: {
            path: `${contractsDir}/_module-exports.ts`,
            lines: [`export * from "@/${moduleName}/contracts/${name}.errors.js";`],
        },
    };
}

function buildCoreScaffold(moduleName: string, name: string): ScaffoldOutput {
    const dir = `src/${moduleName}/impl/core/${name}`;
    return {
        newFiles: {
            [`${dir}/${name}.ts`]: coreClassContents(name),
            [`${dir}/${name}.test.ts`]: coreTestContents(moduleName, name),
            [`${dir}/_module.ts`]: `export * from "@/${moduleName}/impl/core/${name}/${name}.js";\n`,
        },
        groupExport: {
            path: `src/${moduleName}/impl/core/_module-exports.ts`,
            lines: [`export * from "@/${moduleName}/impl/core/${name}/_module.js";`],
        },
    };
}

function buildAdapterScaffold(moduleName: string, name: string): ScaffoldOutput {
    const dir = `src/${moduleName}/impl/adapters/${name}-adapter`;
    return {
        newFiles: {
            [`${dir}/${name}.adapter.ts`]: adapterClassContents(name),
            [`${dir}/${name}.adapter.test.ts`]: adapterTestContents(moduleName, name),
            [`${dir}/_module-exports.ts`]: `export * from "@/${moduleName}/impl/adapters/${name}-adapter/${name}.adapter.js";\n`,
        },
    };
}

function buildMiddlewareScaffold(moduleName: string, name: string): ScaffoldOutput {
    const dir = `src/${moduleName}/impl/middlewares/${name}`;
    return {
        newFiles: {
            [`${dir}/${name}.ts`]: middlewareContents(name),
            [`${dir}/${name}.test.ts`]: middlewareTestContents(moduleName, name),
            [`${dir}/_module.ts`]: `export * from "@/${moduleName}/impl/middlewares/${name}/${name}.js";\n`,
        },
        groupExport: {
            path: `src/${moduleName}/impl/middlewares/_module-exports.ts`,
            lines: [`export * from "@/${moduleName}/impl/middlewares/${name}/_module.js";`],
        },
    };
}

function buildPluginScaffold(moduleName: string, name: string): ScaffoldOutput {
    const dir = `src/${moduleName}/impl/plugins/${name}`;
    return {
        newFiles: {
            [`${dir}/${name}.ts`]: pluginContents(moduleName, name),
            [`${dir}/${name}.test.ts`]: pluginTestContents(moduleName, name),
            [`${dir}/_module.ts`]: `export * from "@/${moduleName}/impl/plugins/${name}/${name}.js";\n`,
        },
        groupExport: {
            path: `src/${moduleName}/impl/plugins/_module-exports.ts`,
            lines: [`export * from "@/${moduleName}/impl/plugins/${name}/_module.js";`],
        },
    };
}

function buildTestUtilityScaffold(moduleName: string, name: string): ScaffoldOutput {
    const dir = `src/${moduleName}/impl/test-utilities`;
    return {
        newFiles: {
            [`${dir}/${name}.test-suite.ts`]: testSuiteContents(moduleName, name),
        },
        groupExport: {
            path: `${dir}/_module-exports.ts`,
            lines: [`export * from "@/${moduleName}/impl/test-utilities/${name}.test-suite.js";`],
        },
    };
}

export function buildScaffold(
    kind: GeneratorKind,
    moduleName: string,
    componentName: string,
): ScaffoldOutput & { suggestions: Array<string> } {
    const scaffold = (() => {
        switch (kind) {
            case "module":
                return buildModuleScaffold(moduleName, componentName);
            case "contracts":
                return buildContractsScaffold(moduleName, componentName);
            case "errors":
                return buildErrorsScaffold(moduleName, componentName);
            case "core":
                return buildCoreScaffold(moduleName, componentName);
            case "adapter":
                return buildAdapterScaffold(moduleName, componentName);
            case "middleware":
                return buildMiddlewareScaffold(moduleName, componentName);
            case "plugin":
                return buildPluginScaffold(moduleName, componentName);
            case "test-utility":
                return buildTestUtilityScaffold(moduleName, componentName);
        }
    })();
    return { ...scaffold, suggestions: scaffold.suggestions ?? [] };
}

export function buildPackageExports(
    kind: GeneratorKind,
    moduleName: string,
    componentName: string,
): Record<string, string> {
    switch (kind) {
        case "module":
            return {
                [`./${moduleName}`]: `${moduleName}/impl/core/_module-exports`,
                [`./${moduleName}/contracts`]: `${moduleName}/contracts/_module-exports`,
            };
        case "contracts":
        case "errors":
            return {
                [`./${moduleName}/contracts`]: `${moduleName}/contracts/_module-exports`,
            };
        case "core":
            return {
                [`./${moduleName}`]: `${moduleName}/impl/core/_module-exports`,
            };
        case "adapter":
            return {
                [`./${moduleName}/${componentName}-adapter`]: `${moduleName}/impl/adapters/${componentName}-adapter/_module-exports`,
            };
        case "middleware":
            return {
                [`./${moduleName}/middlewares`]: `${moduleName}/impl/middlewares/_module-exports`,
            };
        case "plugin":
            return {
                [`./${moduleName}/plugins`]: `${moduleName}/impl/plugins/_module-exports`,
            };
        case "test-utility":
            return {
                [`./${moduleName}/test-utilities`]: `${moduleName}/impl/test-utilities/_module-exports`,
            };
    }
}
