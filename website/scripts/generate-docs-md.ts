import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { Code, Nodes, Root } from "mdast";
import codeImport from "remark-code-import";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified, type Plugin } from "unified";
import type { VFile } from "vfile";

const here = dirname(fileURLToPath(import.meta.url));
const websiteDir = resolve(here, "..");
const repoRoot = resolve(websiteDir, "..");
const contentDir = resolve(websiteDir, "src/content/docs/docs");
const outputDir = resolve(repoRoot, "packages/eridu-tech/dist/__docs");

const explicitTitleRegex = /title=(?<quote>["'])(?<title>.*?)\1/;
const fileMetaRegex = /^file=(?<path>.+?)(?:#L(?<start>\d+)(?:-L?(?<end>\d+))?)?$/;
const nameMetaRegex = /^name=(?<name>.+)$/;
const hideSuppressionsMeta = "hide-suppressions";

const suppressionLineRegex =
    /^(?:\/\/\s*@ts-(?:ignore|expect-error|nocheck)|\/\/\s*eslint-disable-next-line\s+@typescript-eslint\/ban-ts-comment|\/\*\s*eslint-disable(?:-next-line)?\s+@typescript-eslint\/ban-ts-comment\s*\*\/)(?:\s+--.*)?$/;

function splitMeta(meta: string): Array<string> {
    const tokens: Array<string> = [];
    let token = "";
    let quote: string | null = null;
    let escaped = false;

    for (const character of meta) {
        if (escaped) {
            escaped = false;
        } else if (character === "\\") {
            escaped = true;
        } else if (quote === null && (character === '"' || character === "'")) {
            quote = character;
        } else if (character === quote) {
            quote = null;
        } else if (character === " " && quote === null) {
            tokens.push(token);
            token = "";
            continue;
        }

        token += character;
    }

    tokens.push(token);
    return tokens;
}

function displayPath(value: string): string {
    return value.replace(/\\ /g, " ");
}

function readName(tokens: Array<string>): string | undefined {
    const token = tokens.find((item) => item.startsWith("name="));
    const value = token === undefined ? undefined : nameMetaRegex.exec(token)?.groups?.["name"];
    if (value === undefined || value === "") {
        return undefined;
    }
    return displayPath(value.replace(/^(["'])(.*)\1$/s, "$2"));
}

function readFileMeta(tokens: Array<string>): { path: string } | undefined {
    const token = tokens.find((item) => item.startsWith("file="));
    if (token === undefined) {
        return undefined;
    }
    const match = fileMetaRegex.exec(token);
    const path = match?.groups?.["path"];
    if (path === undefined) {
        return undefined;
    }
    return { path: displayPath(path) };
}

function hideSuppressionLines(value: string): string {
    return value
        .split(/\r?\n/)
        .filter((line) => !suppressionLineRegex.test(line.trim()))
        .join("\n");
}

function visitCodeNodes(node: Nodes, callback: (node: Code) => void): void {
    if (node.type === "code") {
        callback(node);
        return;
    }

    if ("children" in node) {
        for (const child of node.children) {
            visitCodeNodes(child, callback);
        }
    }
}

function normalizeImportedCode(): (tree: Root) => void {
    return (tree: Root) => {
        visitCodeNodes(tree, (node) => {
            const tokens = splitMeta(node.meta ?? "");
            const file = readFileMeta(tokens);
            if (file === undefined) {
                return;
            }

            if (tokens.includes(hideSuppressionsMeta)) {
                node.value = hideSuppressionLines(node.value);
            }

            const pluginTokens = tokens.filter(
                (token) => token.startsWith("name=") || token === hideSuppressionsMeta,
            );
            const restMeta = tokens
                .filter((token) => !token.startsWith("file=") && !pluginTokens.includes(token))
                .join(" ");
            const title = readName(tokens) ?? file.path;
            node.meta = explicitTitleRegex.test(restMeta)
                ? restMeta
                : `${restMeta} title="${title}"`.trim();
            node.value = node.value.replace(/\r\n/g, "\n").replace(/\n$/, "");
        });
    };
}

async function collectMarkdownFiles(dir: string): Promise<Array<string>> {
    const files: Array<string> = [];
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await collectMarkdownFiles(fullPath)));
        } else if (entry.isFile() && extname(entry.name) === ".md") {
            files.push(fullPath);
        }
    }

    return files.sort();
}

function restoreGfmAlerts(markdown: string): string {
    return markdown.replace(
        /^(\s*(?:>\s*)+)\\\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|DANGER)\]/gm,
        "$1[!$2]",
    );
}

const remarkCodeImport: Plugin<[{ rootDir: string }], Root> = (options) => {
    const transformer = codeImport(options);
    return async (tree: Root, file: VFile): Promise<void> => {
        await transformer(tree, file);
    };
};

const processor = unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkGfm)
    .use(remarkCodeImport, { rootDir: websiteDir })
    .use(normalizeImportedCode)
    .use(remarkStringify, {
        bullet: "-",
        emphasis: "*",
        strong: "*",
        fences: true,
        listItemIndent: "one",
        rule: "-",
    })
    .freeze();

const files = await collectMarkdownFiles(contentDir);
await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });

for (const file of files) {
    const source = await readFile(file, "utf8");
    const result = await processor.process({ value: source, path: file });
    const relativePath = relative(contentDir, file);
    const outputPath = join(outputDir, relativePath);

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, restoreGfmAlerts(String(result)), "utf8");
}

console.log(
    `[docs] Converted ${String(files.length)} markdown files -> ${relative(repoRoot, outputDir)}`,
);
