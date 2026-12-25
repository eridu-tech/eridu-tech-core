import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { defineMdastPlugin } from "satteri";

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
    const token = tokens.find((token) => token.startsWith("name="));
    const value = token === undefined ? undefined : nameMetaRegex.exec(token)?.groups?.["name"];
    if (value === undefined || value === "") return undefined;
    return displayPath(value.replace(/^(["'])(.*)\1$/s, "$2"));
}

function readFileMeta(
    tokens: Array<string>,
): { path: string; start?: number; end?: number } | undefined {
    const token = tokens.find((token) => token.startsWith("file="));
    if (token === undefined) return undefined;
    const match = fileMetaRegex.exec(token);
    const path = match?.groups?.["path"];
    if (path === undefined) return undefined;
    const start = match?.groups?.["start"];
    const end = match?.groups?.["end"] ?? start;
    return {
        path: displayPath(path),
        ...(start === undefined ? {} : { start: Number(start) }),
        ...(end === undefined ? {} : { end: Number(end) }),
    };
}

function hideSuppressionLines(value: string): string {
    return value
        .split(/\r?\n/)
        .filter((line) => !suppressionLineRegex.test(line.trim()))
        .join("\n");
}

export default function satteriCodeImport() {
    return defineMdastPlugin({
        name: "satteri-code-import",
        code(node, ctx) {
            const meta = node.meta ?? "";
            const tokens = splitMeta(meta);
            const file = readFileMeta(tokens);
            if (!file) return;

            if (!ctx.fileURL) {
                throw new Error(`Cannot resolve code import "${file.path}" without a file URL.`);
            }

            const sourcePath = resolve(dirname(fileURLToPath(ctx.fileURL)), file.path);
            let content = readFileSync(sourcePath, "utf8");
            if (file.start !== undefined) {
                const lines = content.split(/\r?\n/);
                content = lines.slice(file.start - 1, file.end).join("\n");
            }

            const pluginTokens = tokens.filter(
                (token) => token.startsWith("name=") || token === hideSuppressionsMeta,
            );
            const restMeta = tokens
                .filter((token) => !token.startsWith("file=") && !pluginTokens.includes(token))
                .join(" ");

            if (tokens.includes(hideSuppressionsMeta)) {
                content = hideSuppressionLines(content);
            }

            const title = readName(tokens) ?? file.path;
            const nextMeta = explicitTitleRegex.test(restMeta)
                ? restMeta
                : `${restMeta} title="${title}"`.trim();

            ctx.setField(node, "meta", nextMeta);
            ctx.setField(node, "value", content.replace(/\r\n/g, "\n").replace(/\n$/, ""));
        },
    });
}
