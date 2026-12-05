/**
 * @module LazyFile
 */

import { describe, expect, test, vi } from "vitest";

import { BlobContent } from "@/lazy-file/blob-content.js";
import { LazyBlob } from "@/lazy-file/lazy-blob.js";

import type { LazyFileContent } from "@/lazy-file/types.js";

function encode(value: string): Uint8Array<ArrayBuffer> {
    return new TextEncoder().encode(value);
}

function createStream(
    chunks: Array<Uint8Array<ArrayBuffer>>,
): AsyncIterable<Uint8Array<ArrayBuffer>> {
    return {
        async *[Symbol.asyncIterator](): AsyncIterator<
            Uint8Array<ArrayBuffer>
        > {
            for (const chunk of chunks) {
                yield Promise.resolve(chunk);
            }
        },
    };
}

function createContent(
    chunks: Array<Uint8Array<ArrayBuffer>>,
): LazyFileContent {
    return {
        byteLength: chunks.reduce(
            (total, chunk) => total + chunk.byteLength,
            0,
        ),
        stream: createStream(chunks),
    };
}

function createBlobContent(content: LazyFileContent): BlobContent {
    return new BlobContent(content, (...args) => new LazyBlob(...args));
}

async function readAll(
    stream: ReadableStream<Uint8Array<ArrayBuffer>>,
): Promise<Array<number>> {
    const bytes: Array<number> = [];
    for await (const chunk of stream) {
        bytes.push(...chunk);
    }
    return bytes;
}

describe(
    "class: BlobContent",
    { tags: ["Memory", "Implementations", "LazyFile"] },
    () => {
        describe("property: size", () => {
            test("Should return the content byte length", () => {
                const content = createBlobContent(
                    createContent([encode("héllo")]),
                );

                expect(content.size).toBe(6);
            });

            test("Should return 0 for empty content", () => {
                const content = createBlobContent(createContent([]));

                expect(content.size).toBe(0);
            });
        });

        describe("method: bytes", () => {
            test("Should return the content as a Uint8Array", async () => {
                const content = createBlobContent(
                    createContent([encode("hello")]),
                );

                const bytes = await content.bytes();

                expect(bytes).toBeInstanceOf(Uint8Array);
                expect(bytes.byteLength).toBe(5);
                expect(Array.from(bytes)).toEqual([104, 101, 108, 108, 111]);
            });

            test("Should concatenate all chunks", async () => {
                const content = createBlobContent(
                    createContent([encode("ab"), encode("cd")]),
                );

                const bytes = await content.bytes();

                expect(Array.from(bytes)).toEqual([97, 98, 99, 100]);
            });

            test("Should return an ArrayBuffer-backed view", async () => {
                const content = createBlobContent(
                    createContent([encode("hello")]),
                );

                const bytes = await content.bytes();

                expect(bytes.buffer).toBeInstanceOf(ArrayBuffer);
            });
        });

        describe("method: arrayBuffer", () => {
            test("Should return the content as an ArrayBuffer", async () => {
                const content = createBlobContent(
                    createContent([encode("hello")]),
                );

                const buffer = await content.arrayBuffer();

                expect(buffer).toBeInstanceOf(ArrayBuffer);
                expect(buffer.byteLength).toBe(5);
                expect(Array.from(new Uint8Array(buffer))).toEqual([
                    104, 101, 108, 108, 111,
                ]);
            });
        });

        describe("method: text", () => {
            test("Should decode the content as UTF-8", async () => {
                const content = createBlobContent(
                    createContent([encode("héllo")]),
                );

                await expect(content.text()).resolves.toBe("héllo");
            });

            test("Should decode a UTF-8 sequence split across chunks", async () => {
                const content = createBlobContent(
                    createContent([
                        new Uint8Array([0xc3]),
                        new Uint8Array([0xa9]),
                    ]),
                );

                await expect(content.text()).resolves.toBe("é");
            });

            test("Should return an empty string for empty content", async () => {
                const content = createBlobContent(createContent([]));

                await expect(content.text()).resolves.toBe("");
            });
        });

        describe("method: stream", () => {
            test("Should return a ReadableStream", () => {
                const content = createBlobContent(
                    createContent([encode("hello")]),
                );

                expect(content.stream()).toBeInstanceOf(ReadableStream);
            });

            test("Should yield the content bytes", async () => {
                const content = createBlobContent(
                    createContent([encode("he"), encode("llo")]),
                );

                await expect(readAll(content.stream())).resolves.toEqual([
                    104, 101, 108, 108, 111,
                ]);
            });
        });

        describe("method: slice", () => {
            const text = "hello world";

            test("Should return a LazyBlob", () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                expect(content.slice(0, 5)).toBeInstanceOf(LazyBlob);
            });

            test("Should default to the whole content", () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                expect(content.slice().size).toBe(11);
            });

            test("Should return a blob with the sliced contents", async () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                const sliced = content.slice(2, 5);

                expect(sliced.size).toBe(3);
                await expect(sliced.text()).resolves.toBe("llo");
            });

            test("Should exclude the byte at end", async () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                const sliced = content.slice(0, 5);

                await expect(sliced.text()).resolves.toBe("hello");
            });

            test("Should support a negative start", async () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                const sliced = content.slice(-5);

                expect(sliced.size).toBe(5);
                await expect(sliced.text()).resolves.toBe("world");
            });

            test("Should support a negative end", async () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                const sliced = content.slice(0, -3);

                await expect(sliced.text()).resolves.toBe("hello wo");
            });

            test("Should return size 0 when start is greater than size", async () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                const sliced = content.slice(100);

                expect(sliced.size).toBe(0);
                await expect(sliced.text()).resolves.toBe("");
            });

            test("Should return size 0 when start is greater than end", async () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                const sliced = content.slice(5, 0);

                expect(sliced.size).toBe(0);
                await expect(sliced.text()).resolves.toBe("");
            });

            test("Should slice across multiple chunks", async () => {
                const parts = ["  hello ", "world", "!", "  ", "extra stuff"];
                const content = createBlobContent(
                    createContent(parts.map((part) => encode(part))),
                );

                const sliced = content.slice(2, -13);

                expect(sliced.size).toBe(12);
                await expect(sliced.text()).resolves.toBe("hello world!");
            });

            test("Should set the content type", () => {
                const content = createBlobContent(
                    createContent([encode(text)]),
                );

                expect(content.slice(0, 5, "text/plain").type).toBe(
                    "text/plain",
                );
            });

            test("Should not read the source stream until the slice is consumed", async () => {
                const onRead = vi.fn();
                const source: LazyFileContent = {
                    byteLength: 11,
                    stream: {
                        async *[Symbol.asyncIterator](): AsyncIterator<
                            Uint8Array<ArrayBuffer>
                        > {
                            onRead();
                            yield Promise.resolve(encode(text));
                        },
                    },
                };
                const content = createBlobContent(source);

                const sliced = content.slice(0, 5);

                expect(sliced.size).toBe(5);
                expect(onRead).not.toHaveBeenCalled();
                await expect(sliced.text()).resolves.toBe("hello");
                expect(onRead).toHaveBeenCalledOnce();
            });
        });
    },
);
