/**
 * @module LazyFile
 */

import { describe, expect, test } from "vitest";

import { resolveLazyableFileContent } from "@/lazy-file/resolve-lazyable-file-content.js";

import type { BlobPart } from "node:buffer";

import type { LazyFileContent } from "@/lazy-file/types.js";

async function collect(
    iterable: AsyncIterable<Uint8Array<ArrayBuffer>>,
): Promise<Array<Uint8Array<ArrayBuffer>>> {
    const chunks: Array<Uint8Array<ArrayBuffer>> = [];
    for await (const chunk of iterable) {
        chunks.push(chunk);
    }
    return chunks;
}

describe(
    "function: resolveLazyableFileContent",
    { tags: ["Memory", "Implementations", "LazyFile"] },
    () => {
        test("Should return lazy file content unchanged", async () => {
            const content: LazyFileContent = {
                stream: {
                    async *[Symbol.asyncIterator](): AsyncIterator<
                        Uint8Array<ArrayBuffer>
                    > {
                        yield Promise.resolve(new Uint8Array([0x01]));
                    },
                },
                byteLength: 1,
            };

            const result = resolveLazyableFileContent(content);

            expect(result).toBe(content);
            const chunks = await collect(result.stream);
            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([[0x01]]);
        });

        test("Should convert an array of parts into lazy file content", async () => {
            const parts: Array<BlobPart> = ["ab", new Uint8Array([0x63])];

            const result = resolveLazyableFileContent(parts);

            expect(result.byteLength).toBe(3);
            const chunks = await collect(result.stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x61, 0x62],
                [0x63],
            ]);
        });

        test("Should yield no chunks when the array is empty", async () => {
            const result = resolveLazyableFileContent([]);

            expect(result.byteLength).toBe(0);
            await expect(collect(result.stream)).resolves.toEqual([]);
        });
    },
);
