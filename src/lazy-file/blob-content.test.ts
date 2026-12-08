/**
 * @module LazyFile
 */

import { describe, expect, test, vi } from "vitest";

import { BlobContent } from "@/lazy-file/blob-content.js";
import { LazyBlob } from "@/lazy-file/lazy-blob.js";
import {
    createLazyFileContent,
    encode,
    resolveStream,
} from "@/test-utilities/functions/_module.js";

import type { LazyFileContent } from "@/lazy-file/types.js";

describe(
    "class: BlobContent",
    { tags: ["Memory", "Implementations", "LazyFile"] },
    () => {
        describe("property: size", () => {
            test("Should return the content byte length", () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("héllo")]),
                    (...args) => new LazyBlob(...args),
                );

                expect(content.size).toBe(6);
            });

            test("Should return 0 for empty content", () => {
                const content = new BlobContent(
                    createLazyFileContent([]),
                    (...args) => new LazyBlob(...args),
                );

                expect(content.size).toBe(0);
            });
        });

        describe("method: bytes", () => {
            test("Should return the content as a Uint8Array", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("hello")]),
                    (...args) => new LazyBlob(...args),
                );

                const bytes = await content.bytes();

                expect(bytes).toBeInstanceOf(Uint8Array);
                expect(bytes.byteLength).toBe(5);
                expect(Array.from(bytes)).toEqual([104, 101, 108, 108, 111]);
            });

            test("Should concatenate all chunks", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("ab"), encode("cd")]),
                    (...args) => new LazyBlob(...args),
                );

                const bytes = await content.bytes();

                expect(Array.from(bytes)).toEqual([97, 98, 99, 100]);
            });

            test("Should return an ArrayBuffer-backed view", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("hello")]),
                    (...args) => new LazyBlob(...args),
                );

                const bytes = await content.bytes();

                expect(bytes.buffer).toBeInstanceOf(ArrayBuffer);
            });
        });

        describe("method: arrayBuffer", () => {
            test("Should return the content as an ArrayBuffer", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("hello")]),
                    (...args) => new LazyBlob(...args),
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
                const content = new BlobContent(
                    createLazyFileContent([encode("héllo")]),
                    (...args) => new LazyBlob(...args),
                );

                await expect(content.text()).resolves.toBe("héllo");
            });

            test("Should decode a UTF-8 sequence split across chunks", async () => {
                const content = new BlobContent(
                    createLazyFileContent([
                        new Uint8Array([0xc3]),
                        new Uint8Array([0xa9]),
                    ]),
                    (...args) => new LazyBlob(...args),
                );

                await expect(content.text()).resolves.toBe("é");
            });

            test("Should return an empty string for empty content", async () => {
                const content = new BlobContent(
                    createLazyFileContent([]),
                    (...args) => new LazyBlob(...args),
                );

                await expect(content.text()).resolves.toBe("");
            });
        });

        describe("method: stream", () => {
            test("Should return a ReadableStream", () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("hello")]),
                    (...args) => new LazyBlob(...args),
                );

                expect(content.stream()).toBeInstanceOf(ReadableStream);
            });

            test("Should yield the content bytes", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode("he"), encode("llo")]),
                    (...args) => new LazyBlob(...args),
                );

                await expect(resolveStream(content.stream())).resolves.toEqual(
                    new Uint8Array([104, 101, 108, 108, 111]),
                );
            });
        });

        describe("method: slice", () => {
            const text = "hello world";

            test("Should return a LazyBlob", () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                expect(content.slice(0, 5)).toBeInstanceOf(LazyBlob);
            });

            test("Should default to the whole content", () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                expect(content.slice().size).toBe(11);
            });

            test("Should return a blob with the sliced contents", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(2, 5);

                expect(sliced.size).toBe(3);
                await expect(sliced.text()).resolves.toBe("llo");
            });

            test("Should exclude the byte at end", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(0, 5);

                await expect(sliced.text()).resolves.toBe("hello");
            });

            test("Should support a negative start", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(-5);

                expect(sliced.size).toBe(5);
                await expect(sliced.text()).resolves.toBe("world");
            });

            test("Should support a negative end", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(0, -3);

                await expect(sliced.text()).resolves.toBe("hello wo");
            });

            test("Should return size 0 when start is greater than size", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(100);

                expect(sliced.size).toBe(0);
                await expect(sliced.text()).resolves.toBe("");
            });

            test("Should return size 0 when start is greater than end", async () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(5, 0);

                expect(sliced.size).toBe(0);
                await expect(sliced.text()).resolves.toBe("");
            });

            test("Should slice across multiple chunks", async () => {
                const parts = ["  hello ", "world", "!", "  ", "extra stuff"];
                const content = new BlobContent(
                    createLazyFileContent(parts.map((part) => encode(part))),
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(2, -13);

                expect(sliced.size).toBe(12);
                await expect(sliced.text()).resolves.toBe("hello world!");
            });

            test("Should set the content type", () => {
                const content = new BlobContent(
                    createLazyFileContent([encode(text)]),
                    (...args) => new LazyBlob(...args),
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
                const content = new BlobContent(
                    source,
                    (...args) => new LazyBlob(...args),
                );

                const sliced = content.slice(0, 5);

                expect(sliced.size).toBe(5);
                expect(onRead).not.toHaveBeenCalled();
                await expect(sliced.text()).resolves.toBe("hello");
                expect(onRead).toHaveBeenCalledOnce();
            });
        });
    },
);
