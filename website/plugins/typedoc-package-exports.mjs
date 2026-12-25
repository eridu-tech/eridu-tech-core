// @ts-check

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Converter, DeclarationReflection, ReflectionKind } from "typedoc";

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
 * @typedef {{
 *     reflection: import("typedoc").DeclarationReflection;
 *     fullName: string;
 * }} PendingRestore
 */

/**
 * @param {import("typedoc").Context} context
 * @param {Map<string, string>} moduleNamesBySource
 * @param {string} packageName
 * @param {PendingRestore[]} pendingRestores
 */
function groupModulesByComponent(context, moduleNamesBySource, packageName, pendingRestores) {
    const project = context.project;
    const packagePrefix = `${packageName}/`;
    /** @type {Map<string, Array<{ reflection: import("typedoc").DeclarationReflection; fullName: string; routingName: string }>>} */
    const components = new Map();

    for (const reflection of project.getReflectionsByKind(ReflectionKind.Module)) {
        const symbol = context.getSymbolFromReflection(reflection);
        const sourceFile = symbol?.declarations?.[0]?.getSourceFile().fileName;

        if (!sourceFile) {
            continue;
        }

        const moduleName = moduleNamesBySource.get(normalizePath(sourceFile));

        if (!moduleName) {
            continue;
        }

        reflection.name = moduleName;

        if (reflection.parent !== project) {
            continue;
        }

        const declaration = /** @type {import("typedoc").DeclarationReflection} */ (reflection);
        const subpath = moduleName.startsWith(packagePrefix)
            ? moduleName.slice(packagePrefix.length)
            : moduleName;
        const [componentName, ...rest] = subpath.split("/");
        const relativeName = rest.join("/");
        const children = components.get(componentName) ?? [];

        children.push({
            reflection: declaration,
            fullName: moduleName,
            routingName: relativeName || "core",
        });
        components.set(componentName, children);
    }

    for (const [componentName, children] of components) {
        const parent = new DeclarationReflection(componentName, ReflectionKind.Module, project);
        project.addChild(parent);
        project.registerReflection(parent, undefined, undefined);

        for (const child of children) {
            const currentParent = child.reflection.parent;

            if (currentParent && currentParent !== parent) {
                /** @type {import("typedoc").ContainerReflection} */ (currentParent).removeChild(
                    child.reflection,
                );
            }

            if (child.reflection.parent !== parent) {
                child.reflection.parent = parent;
                parent.addChild(child.reflection);
            }

            // Routing composes module paths from parent and child aliases, so the
            // child alias must not contain the package prefix. The full public
            // import specifier is restored before pages render.
            child.reflection.name = child.routingName;
            pendingRestores.push({
                reflection: child.reflection,
                fullName: child.fullName,
            });
        }

        delete parent.groups;
        delete parent.categories;
    }

    delete project.groups;
    delete project.categories;
}

/**
 * TypeDoc plugin entry point.
 *
 * Groups entry-point module reflections under their component so API pages
 * mirror the package structure. Component overview pages list the public
 * module import paths, while each module keeps its own API page.
 *
 * @param {import("typedoc").Application} app
 */
export function load(app) {
    const moduleNamesBySource = buildModuleNamesBySource();
    const { name: packageName } = /** @type {PackageManifest} */ (
        JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, "package.json"), "utf8"))
    );
    /** @type {PendingRestore[]} */
    let pendingRestores = [];

    app.renderer.on("beginRender", () => {
        /** @type {Set<import("typedoc").ContainerReflection>} */
        const componentParents = new Set();

        for (const { reflection, fullName } of pendingRestores) {
            reflection.name = fullName;

            if (reflection.parent) {
                componentParents.add(
                    /** @type {import("typedoc").ContainerReflection} */ (reflection.parent),
                );
            }
        }

        for (const parent of componentParents) {
            for (const group of parent.groups ?? []) {
                if (group.title === "Modules") {
                    group.children.sort((a, b) => a.name.localeCompare(b.name));
                }
            }
        }

        pendingRestores = [];
    });

    app.converter.on(
        Converter.EVENT_RESOLVE_BEGIN,
        (context) => {
            pendingRestores = [];
            groupModulesByComponent(context, moduleNamesBySource, packageName, pendingRestores);
        },
        10000,
    );
}
