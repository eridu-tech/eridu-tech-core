/**
 * @module LazyFile
 */

import { describe, expect, test, vi } from "vitest";

import { LazyBlob } from "@/lazy-file/lazy-blob.js";

import type { LazyFileContent } from "@/lazy-file/types.js";

function encode(value: string): Uint8Array<ArrayBuffer> {
    return new TextEncoder().encode(value);
}

function createContent(chunks: Array<string>): LazyFileContent {
    const encodedChunks = chunks.map((chunk) => encode(chunk));
    return {
        byteLength: encodedChunks.reduce(
            (total, chunk) => total + chunk.byteLength,
            0,
        ),
        stream: {
            async *[Symbol.asyncIterator](): AsyncIterator<
                Uint8Array<ArrayBuffer>
            > {
                for (const chunk of encodedChunks) {
                    yield Promise.resolve(chunk);
                }
            },
        },
    };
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
    "class: LazyBlob",
    { tags: ["Memory", "Derivables", "LazyFile"] },
    () => {
        describe("instanceof", () => {
            test("Should be an instance of LazyBlob", () => {
                const blob = new LazyBlob(["hello"]);

                expect(blob).toBeInstanceOf(LazyBlob);
            });

            test("Should be an instance of Blob", () => {
                const blob = new LazyBlob(["hello"]);

                expect(blob).toBeInstanceOf(Blob);
            });

            test("Should not be an instance of File", () => {
                const blob = new LazyBlob(["hello"]);

                expect(blob).not.toBeInstanceOf(File);
            });
        });

        describe("property: size", () => {
            test("Should return 0 for empty content", () => {
                expect(new LazyBlob([]).size).toBe(0);
            });

            test("Should return the UTF-8 byte length of string parts", () => {
                expect(new LazyBlob(["héllo"]).size).toBe(6);
            });

            test("Should sum the sizes of mixed parts", () => {
                const blob = new LazyBlob([new Blob(["hello"]), " world"]);

                expect(blob.size).toBe(11);
            });
        });

        describe("property: type", () => {
            test("Should default to an empty string", () => {
                expect(new LazyBlob(["hello"]).type).toBe("");
            });

            test("Should use the provided type", () => {
                const blob = new LazyBlob(["hello"], { type: "text/plain" });

                expect(blob.type).toBe("text/plain");
            });
        });

        describe("method: text", () => {
            test("Should decode string parts as UTF-8", async () => {
                const blob = new LazyBlob(["héllo"]);

                await expect(blob.text()).resolves.toBe("héllo");
            });

            test("Should include Blob parts", async () => {
                const blob = new LazyBlob([new Blob(["hello world"])]);

                await expect(blob.text()).resolves.toBe("hello world");
            });

            test("Should read lazily provided content", async () => {
                const blob = new LazyBlob(createContent(["hello ", "world"]));

                expect(blob.size).toBe(11);
                await expect(blob.text()).resolves.toBe("hello world");
            });

            test("Should return an empty string for empty content", async () => {
                await expect(new LazyBlob([]).text()).resolves.toBe("");
            });
        });

        describe("method: bytes", () => {
            test("Should return the content as a Uint8Array", async () => {
                const blob = new LazyBlob(["hello"]);

                const bytes = await blob.bytes();

                expect(bytes).toBeInstanceOf(Uint8Array);
                expect(bytes.byteLength).toBe(5);
                expect(Array.from(bytes)).toEqual([104, 101, 108, 108, 111]);
            });
        });

        describe("method: arrayBuffer", () => {
            test("Should return the content as an ArrayBuffer", async () => {
                const blob = new LazyBlob(["hello"]);

                const buffer = await blob.arrayBuffer();

                expect(buffer).toBeInstanceOf(ArrayBuffer);
                expect(buffer.byteLength).toBe(5);
                expect(Array.from(new Uint8Array(buffer))).toEqual([
                    104, 101, 108, 108, 111,
                ]);
            });
        });

        describe("method: stream", () => {
            test("Should yield the content bytes", async () => {
                const blob = new LazyBlob(["he", "llo"]);

                await expect(readAll(blob.stream())).resolves.toEqual([
                    104, 101, 108, 108, 111,
                ]);
            });
        });

        describe("method: slice", () => {
            test("Should return a Blob", () => {
                const blob = new LazyBlob(["hello world"]);

                const sliced = blob.slice(0, 5);

                expect(sliced).toBeInstanceOf(LazyBlob);
                expect(sliced).toBeInstanceOf(Blob);
            });

            test("Should default to the whole content", () => {
                const blob = new LazyBlob(["hello world"]);

                expect(blob.slice().size).toBe(11);
            });

            test("Should return the sliced contents", async () => {
                const blob = new LazyBlob(["hello world"]);

                const sliced = blob.slice(2, 5);

                expect(sliced.size).toBe(3);
                await expect(sliced.text()).resolves.toBe("llo");
            });

            test("Should support a negative start", async () => {
                const blob = new LazyBlob(["hello world"]);

                const sliced = blob.slice(-5);

                expect(sliced.size).toBe(5);
                await expect(sliced.text()).resolves.toBe("world");
            });

            test("Should support a negative end", async () => {
                const blob = new LazyBlob(["hello world"]);

                const sliced = blob.slice(0, -3);

                await expect(sliced.text()).resolves.toBe("hello wo");
            });

            test("Should return size 0 when start is greater than size", async () => {
                const blob = new LazyBlob(["hello world"]);

                const sliced = blob.slice(100);

                expect(sliced.size).toBe(0);
                await expect(sliced.text()).resolves.toBe("");
            });

            test("Should return size 0 when start is greater than end", () => {
                const blob = new LazyBlob(["hello world"]);

                expect(blob.slice(5, 0).size).toBe(0);
            });

            test("Should slice across multiple parts", async () => {
                const blob = new LazyBlob([
                    "  hello ",
                    "world",
                    "!",
                    "  ",
                    "extra stuff",
                ]);

                const sliced = blob.slice(2, -13);

                expect(blob.size).toBe(27);
                expect(sliced.size).toBe(12);
                await expect(sliced.text()).resolves.toBe("hello world!");
            });

            test("Should set the content type", () => {
                const blob = new LazyBlob(["hello world"]);

                expect(blob.slice(0, 5, "text/plain").type).toBe("text/plain");
            });
        });

        test("Should not read lazily provided content until it is consumed", async () => {
            const onRead = vi.fn();
            const content: LazyFileContent = {
                byteLength: 5,
                stream: {
                    async *[Symbol.asyncIterator](): AsyncIterator<
                        Uint8Array<ArrayBuffer>
                    > {
                        onRead();
                        yield Promise.resolve(encode("hello"));
                    },
                },
            };

            const blob = new LazyBlob(content);

            expect(blob.size).toBe(5);
            expect(onRead).not.toHaveBeenCalled();
            await expect(blob.text()).resolves.toBe("hello");
            expect(onRead).toHaveBeenCalledOnce();
        });
    },
);
