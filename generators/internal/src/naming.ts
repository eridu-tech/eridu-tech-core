export const GENERATOR_KINDS = [
    "module",
    "contracts",
    "errors",
    "core",
    "adapter",
    "middleware",
    "plugin",
    "test-utility",
] as const;

export type GeneratorKind = (typeof GENERATOR_KINDS)[number];

export function toKebabCase(input: string): string {
    return input
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
        .replace(/[\s_]+/g, "-")
        .replace(/[^a-zA-Z0-9-]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();
}

export function isKebabCase(value: string): boolean {
    return /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value);
}

export function toPascalCase(value: string): string {
    return value
        .split("-")
        .filter((part) => part.length > 0)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("");
}

export function toCamelCase(value: string): string {
    const pascal = toPascalCase(value);
    return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function normalizeInput(value: string, label: string): string {
    const normalized = toKebabCase(value);
    if (normalized.length === 0 || !isKebabCase(normalized)) {
        throw new Error(
            `Invalid ${label} "${value}". Use kebab-case, for example "payment-gateway".`,
        );
    }
    return normalized;
}

export function defaultComponentName(kind: GeneratorKind, moduleName: string): string {
    switch (kind) {
        case "middleware":
        case "plugin":
            return `with-${moduleName}`;
        default:
            return moduleName;
    }
}

function stripOptionalSuffix(value: string, suffix: string, label: string): string {
    if (!value.endsWith(suffix)) {
        return value;
    }
    const stripped = value.slice(0, -suffix.length);
    if (stripped.length === 0) {
        throw new Error(`Invalid ${label} name "${value}". Use a name such as "memory".`);
    }
    return stripped;
}

export function resolveComponentName(
    kind: GeneratorKind,
    moduleName: string,
    name: string | undefined,
): string {
    const raw =
        name === undefined || name.trim().length === 0
            ? defaultComponentName(kind, moduleName)
            : name;
    const normalized = normalizeInput(raw, "component name");
    switch (kind) {
        case "adapter":
            return stripOptionalSuffix(normalized, "-adapter", "adapter");
        case "test-utility":
            return stripOptionalSuffix(normalized, "-test-suite", "test utility");
        default:
            return normalized;
    }
}
