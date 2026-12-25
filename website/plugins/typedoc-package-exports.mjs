// @ts-check

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Converter, ReflectionKind } from "typedoc";

/**
 * @typedef {{
 *     types?: string;
 *     default?: string;
 * }} PackageExportCondition
 */

/**
 * @typedef {string | {
 *     types?: string;
 *     import?: string | PackageExportCondition;
 *     require?: string | PackageExportCondition;
 * }} PackageExportTarget
 */

/**
 * @typedef {{
 *     name: string;
 *     exports?: Record<string, PackageExportTarget>;
 * }} PackageManifest
 */

const PACKAGE_DIR = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../packages/eridu-tech",
);

/**
 * @param {string} filePath
 * @returns {string}
 */
function normalizePath(filePath) {
    const resolved = path.resolve(filePath);
    return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

/**
 * @param {PackageExportTarget} target
 * @returns {string | undefined}
 */
function getTypesTarget(target) {
    if (typeof target === "string") {
        return target;
    }

    return (
        target.types ??
        (typeof target.import === "string" ? undefined : target.import?.types) ??
        (typeof target.require === "string" ? undefined : target.require?.types) ??
        (typeof target.import === "string" ? target.import : target.import?.default) ??
        (typeof target.require === "string" ? target.require : target.require?.default)
    );
}

/**
 * @param {string} subpath
 * @param {string} packageName
 * @returns {string}
 */
function getModuleName(subpath, packageName) {
    return subpath === "." ? packageName : `${packageName}/${subpath.replace(/^\.\//, "")}`;
}

/**
 * @returns {Map<string, string>}
 */
function buildModuleNamesBySource() {
    /** @type {PackageManifest} */
    const packageJson = JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, "package.json"), "utf8"));
    const moduleNamesBySource = new Map();

    for (const [subpath, target] of Object.entries(packageJson.exports ?? {})) {
        const typesTarget = getTypesTarget(target);

        if (!typesTarget) {
            continue;
        }

        const sourcePath = path.resolve(
            PACKAGE_DIR,
            typesTarget
                .replace(/^\.\/dist\//, "src/")
                .replace(/\.d\.[cm]?ts$/, ".ts")
                .replace(/\.([cm]?)js$/, ".ts"),
        );

        if (!fs.existsSync(sourcePath)) {
            continue;
        }

        moduleNamesBySource.set(
            normalizePath(sourcePath),
            getModuleName(subpath, packageJson.name),
        );
    }

    return moduleNamesBySource;
}

/**
 * @param {import("typedoc").Context} context
 * @param {Map<string, string>} moduleNamesBySource
 */
function renameModules(context, moduleNamesBySource) {
    for (const reflection of context.project.getReflectionsByKind(ReflectionKind.Module)) {
        const symbol = context.getSymbolFromReflection(reflection);
        const sourceFile = symbol?.declarations?.[0]?.getSourceFile().fileName;

        if (!sourceFile) {
            continue;
        }

        const moduleName = moduleNamesBySource.get(normalizePath(sourceFile));

        if (moduleName) {
            reflection.name = moduleName;
        }
    }
}

/**
 * TypeDoc plugin entry point.
 *
 * Renames entry-point module reflections to their package-prefixed public
 * import specifier so the API reference groups modules by public import path
 * instead of internal source paths.
 *
 * @param {import("typedoc").Application} app
 */
export function load(app) {
    const moduleNamesBySource = buildModuleNamesBySource();

    app.converter.on(
        Converter.EVENT_RESOLVE_BEGIN,
        (context) => renameModules(context, moduleNamesBySource),
        10000,
    );
}
