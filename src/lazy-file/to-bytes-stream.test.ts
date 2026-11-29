/**
 * @module LazyFile
 */

import { describe, expect, test } from "vitest";

import { ToBytesStream } from "@/lazy-file/to-bytes-stream.js";

async function collect(
    iterable: AsyncIterable<Uint8Array>,
): Promise<Array<Uint8Array>> {
    const chunks: Array<Uint8Array> = [];
    for await (const chunk of iterable) {
        chunks.push(chunk);
    }
    return chunks;
}

describe(
    "class: ToBytesStream",
    { tags: ["Memory", "Derivables", "LazyFile"] },
    () => {
        test("Should yield no chunks when content is empty", async () => {
            const stream = new ToBytesStream([]);

            await expect(collect(stream)).resolves.toEqual([]);
        });

        test("Should encode string parts as UTF-8 bytes", async () => {
            const stream = new ToBytesStream(["héllo"]);

            const chunks = await collect(stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x68, 0xc3, 0xa9, 0x6c, 0x6c, 0x6f],
            ]);
        });

        test("Should yield the bytes of a Blob part", async () => {
            const stream = new ToBytesStream([new Blob(["hello"])]);

            const chunks = await collect(stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x68, 0x65, 0x6c, 0x6c, 0x6f],
            ]);
        });

        test("Should yield a view over an ArrayBuffer part", async () => {
            const buffer = new Uint8Array([0x01, 0x02, 0x03]).buffer;
            const stream = new ToBytesStream([buffer]);

            const chunks = await collect(stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x01, 0x02, 0x03],
            ]);
        });

        test("Should respect byteOffset and byteLength of an ArrayBufferView part", async () => {
            const view = new Uint8Array([
                0x09, 0x01, 0x02, 0x03, 0x09,
            ]).subarray(1, 4);
            const stream = new ToBytesStream([view]);

            const chunks = await collect(stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x01, 0x02, 0x03],
            ]);
        });

        test("Should respect byteOffset and byteLength of a DataView part", async () => {
            const buffer = new Uint8Array([0x09, 0x01, 0x02, 0x03, 0x09])
                .buffer;
            const stream = new ToBytesStream([new DataView(buffer, 1, 3)]);

            const chunks = await collect(stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x01, 0x02, 0x03],
            ]);
        });

        test("Should preserve the order of mixed parts", async () => {
            const buffer = new Uint8Array([0x04, 0x05]).buffer;
            const stream = new ToBytesStream([
                "a",
                new Blob(["b"]),
                buffer,
                new Uint8Array([0x63]),
            ]);

            const chunks = await collect(stream);

            expect(chunks.map((chunk) => Array.from(chunk))).toEqual([
                [0x61],
                [0x62],
                [0x04, 0x05],
                [0x63],
            ]);
        });
    },
);
