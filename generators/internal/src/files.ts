export type FlatFiles = Record<string, string>;

export type FileTree = {
    [name: string]: string | FileTree;
};

export function nestFiles(files: FlatFiles): FileTree {
    const root: FileTree = {};
    for (const [filePath, contents] of Object.entries(files)) {
        const segments = filePath.split("/").filter((segment) => segment.length > 0);
        if (segments.length === 0) {
            continue;
        }
        let current = root;
        for (let index = 0; index < segments.length - 1; index++) {
            const segment = segments[index];
            if (segment === undefined) {
                continue;
            }
            const existing = current[segment];
            if (existing === undefined || typeof existing === "string") {
                const next: FileTree = {};
                current[segment] = next;
                current = next;
            } else {
                current = existing;
            }
        }
        const fileName = segments[segments.length - 1];
        if (fileName !== undefined) {
            current[fileName] = contents;
        }
    }
    return root;
}

export function flattenFileTree(files: FileTree, prefix = ""): Array<string> {
    const paths: Array<string> = [];
    for (const [name, entry] of Object.entries(files)) {
        const entryPath = prefix.length === 0 ? name : `${prefix}/${name}`;
        if (typeof entry === "string") {
            paths.push(entryPath);
        } else {
            paths.push(...flattenFileTree(entry, entryPath));
        }
    }
    return paths;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function detectIndent(text: string): string {
    const match = /\n([ \t]+)"/.exec(text);
    return match?.[1] ?? "    ";
}

function createExportEntry(distBase: string): Record<string, unknown> {
    return {
        import: {
            types: `./dist/${distBase}.d.ts`,
            default: `./dist/${distBase}.js`,
        },
        require: {
            types: `./dist/${distBase}.d.cts`,
            default: `./dist/${distBase}.cjs`,
        },
    };
}

export function addPackageExports(
    packageJsonText: string,
    entries: Record<string, string>,
): string | undefined {
    const parsed: unknown = JSON.parse(packageJsonText);
    if (!isRecord(parsed)) {
        throw new Error("package.json must contain a JSON object.");
    }

    const existingExports = parsed["exports"];
    const exportsField: Record<string, unknown> = isRecord(existingExports)
        ? { ...existingExports }
        : {};

    let changed = false;
    for (const [key, distBase] of Object.entries(entries)) {
        if (key in exportsField) {
            continue;
        }
        exportsField[key] = createExportEntry(distBase);
        changed = true;
    }
    if (!changed) {
        return undefined;
    }

    const next = { ...parsed, exports: exportsField };
    const indent = detectIndent(packageJsonText);
    const eol = packageJsonText.includes("\r\n") ? "\r\n" : "\n";
    const trailingNewline = /\r?\n$/.test(packageJsonText) ? eol : "";
    let output = JSON.stringify(next, null, indent);
    if (eol === "\r\n") {
        output = output.replaceAll("\n", "\r\n");
    }
    return output + trailingNewline;
}

function exportedPath(line: string): string {
    const match = /from\s+"([^"]+)"/.exec(line);
    return match?.[1] ?? line;
}

export function addExportLines(contents: string | undefined, newLines: Array<string>): string {
    const eol = contents?.includes("\r\n") === true ? "\r\n" : "\n";
    const lines = (contents ?? "")
        .split(/\r?\n/)
        .map((line) => line.trimEnd())
        .filter((line) => line.trim().length > 0);

    for (const newLine of newLines) {
        if (lines.includes(newLine)) {
            continue;
        }
        const newPath = exportedPath(newLine);
        let insertionIndex = lines.findIndex(
            (existing) => exportedPath(existing).localeCompare(newPath) > 0,
        );
        if (insertionIndex === -1) {
            insertionIndex = lines.length;
        }
        lines.splice(insertionIndex, 0, newLine);
    }
    return `${lines.join(eol)}${eol}`;
}

export function addTagToVitestShims(contents: string, tag: string): string | undefined {
    if (new RegExp(`\\|\\s*"${tag}"`).test(contents)) {
        return undefined;
    }
    const markerIndex = contents.indexOf("type Infra =");
    if (markerIndex === -1) {
        throw new Error("Could not locate the `type Infra =` union in vitest.shims.ts.");
    }
    const semicolonIndex = contents.indexOf(";", markerIndex);
    if (semicolonIndex === -1) {
        throw new Error("Could not locate the end of the `type Infra =` union in vitest.shims.ts.");
    }
    const eol = contents.includes("\r\n") ? "\r\n" : "\n";
    const prefix = contents.slice(0, semicolonIndex).replace(/\s+$/, "");
    const suffix = contents.slice(semicolonIndex);
    return `${prefix}${eol}    | "${tag}"${suffix}`;
}

function findMatchingBracket(contents: string, openBracket: number): number {
    let depth = 0;
    for (let index = openBracket; index < contents.length; index++) {
        const character = contents.charAt(index);
        if (character === "[") {
            depth += 1;
        } else if (character === "]") {
            depth -= 1;
            if (depth === 0) {
                return index;
            }
        }
    }
    return -1;
}

export function addTagToViteConfig(
    contents: string,
    tag: string,
    moduleName: string,
): string | undefined {
    if (new RegExp(`name:\\s*"${tag}"`).test(contents)) {
        return undefined;
    }
    const tagsMatch = /\n[ \t]*tags:\s*\[/.exec(contents);
    if (tagsMatch === null) {
        throw new Error("Could not locate the `tags: [` array in vite.config.ts.");
    }
    const openBracket = contents.indexOf("[", tagsMatch.index);
    if (openBracket === -1) {
        throw new Error("Could not locate the `tags: [` array in vite.config.ts.");
    }
    const closeBracket = findMatchingBracket(contents, openBracket);
    if (closeBracket === -1) {
        throw new Error("Could not locate the end of the `tags: [` array in vite.config.ts.");
    }
    const lineStart = contents.lastIndexOf("\n", closeBracket) + 1;
    const closingIndent = contents.slice(lineStart, closeBracket);
    if (!/^[ \t]*$/.test(closingIndent)) {
        throw new Error("Unexpected formatting of the `tags: [` array in vite.config.ts.");
    }
    const eol = contents.includes("\r\n") ? "\r\n" : "\n";
    const entryIndent = `${closingIndent}    `;
    const fieldIndent = `${entryIndent}    `;
    const insertion =
        [
            `${entryIndent}{`,
            `${fieldIndent}name: "${tag}",`,
            `${fieldIndent}description: "All ${moduleName} tests",`,
            `${entryIndent}},`,
        ].join(eol) + eol;
    return contents.slice(0, lineStart) + insertion + contents.slice(lineStart);
}
