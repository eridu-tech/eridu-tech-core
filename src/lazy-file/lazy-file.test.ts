/**
 * @module LazyFile
 */

import { describe, expect, test, vi } from "vitest";

import { LazyBlob } from "@/lazy-file/lazy-blob.js";
import { LazyFile } from "@/lazy-file/lazy-file.js";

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
    "class: LazyFile",
    { tags: ["Memory", "Derivables", "LazyFile"] },
    () => {
        describe("instanceof", () => {
            test("Should be an instance of LazyFile", () => {
                const file = new LazyFile(["hello"], "hello.txt");

                expect(file).toBeInstanceOf(LazyFile);
            });

            test("Should be an instance of File", () => {
                const file = new LazyFile(["hello"], "hello.txt");

                expect(file).toBeInstanceOf(File);
            });

            test("Should be an instance of Blob", () => {
                const file = new LazyFile(["hello"], "hello.txt");

                expect(file).toBeInstanceOf(Blob);
            });
        });

        describe("metadata", () => {
            test("Should have the correct name, size, type, and lastModified timestamp", () => {
                const lastModified = 1000;
                const file = new LazyFile(["X".repeat(100)], "example.txt", {
                    type: "text/plain",
                    lastModified,
                });

                expect(file.name).toBe("example.txt");
                expect(file.size).toBe(100);
                expect(file.type).toBe("text/plain");
                expect(file.lastModified).toBe(lastModified);
            });

            test("Should default lastModified to a timestamp", () => {
                const file = new LazyFile(["hello"], "hello.txt");

                expect(typeof file.lastModified).toBe("number");
                expect(file.lastModified).toBeGreaterThan(0);
            });

            test("Should default type to an empty string", () => {
                const file = new LazyFile(["hello"], "hello.txt");

                expect(file.type).toBe("");
            });

            test("Should return the UTF-8 byte length as size", () => {
                const file = new LazyFile(["héllo"], "hello.txt");

                expect(file.size).toBe(6);
            });
        });

        describe("method: text", () => {
            test("Should decode string parts as UTF-8", async () => {
                const file = new LazyFile(["héllo"], "hello.txt");

                await expect(file.text()).resolves.toBe("héllo");
            });

            test("Should be initialized with a Blob as the content", async () => {
                const file = new LazyFile(
                    [new Blob(["hello world"], { type: "text/plain" })],
                    "hello.txt",
                    { type: "text/plain" },
                );

                expect(file.size).toBe(11);
                await expect(file.text()).resolves.toBe("hello world");
            });

            test("Should be initialized with another LazyFile as the content", async () => {
                const source = new LazyFile(["hello world"], "hello.txt", {
                    type: "text/plain",
                });
                const file = new LazyFile([source], "copy.txt", {
                    type: "text/plain",
                });

                expect(file.size).toBe(11);
                await expect(file.text()).resolves.toBe("hello world");
            });

            test("Should read lazily provided content", async () => {
                const file = new LazyFile(
                    createContent(["hello ", "world"]),
                    "hello.txt",
                );

                expect(file.size).toBe(11);
                await expect(file.text()).resolves.toBe("hello world");
            });
        });

        describe("method: bytes", () => {
            test("Should return the content as a Uint8Array", async () => {
                const file = new LazyFile(["hello"], "hello.txt");

                const bytes = await file.bytes();

                expect(bytes).toBeInstanceOf(Uint8Array);
                expect(bytes.byteLength).toBe(5);
                expect(Array.from(bytes)).toEqual([104, 101, 108, 108, 111]);
            });
        });

        describe("method: arrayBuffer", () => {
            test("Should return the content as an ArrayBuffer", async () => {
                const file = new LazyFile(["hello"], "hello.txt");

                const buffer = await file.arrayBuffer();

                expect(buffer).toBeInstanceOf(ArrayBuffer);
                expect(buffer.byteLength).toBe(5);
                expect(Array.from(new Uint8Array(buffer))).toEqual([
                    104, 101, 108, 108, 111,
                ]);
            });
        });

        describe("method: stream", () => {
            test("Should yield the content bytes", async () => {
                const file = new LazyFile(["he", "llo"], "hello.txt");

                await expect(readAll(file.stream())).resolves.toEqual([
                    104, 101, 108, 108, 111,
                ]);
            });
        });

        describe("method: slice", () => {
            test("Should return a Blob", () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                const sliced = file.slice(0, 5);

                expect(sliced).toBeInstanceOf(LazyBlob);
                expect(sliced).toBeInstanceOf(Blob);
            });

            test("Should not return a File", () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                expect(file.slice(0, 5)).not.toBeInstanceOf(File);
            });

            test("Should default to the whole content", () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                expect(file.slice().size).toBe(11);
            });

            test("Should return the sliced contents", async () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                const sliced = file.slice(2, 5);

                expect(sliced.size).toBe(3);
                await expect(sliced.text()).resolves.toBe("llo");
            });

            test("Should support a negative start", async () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                const sliced = file.slice(-5);

                expect(sliced.size).toBe(5);
                await expect(sliced.text()).resolves.toBe("world");
            });

            test("Should support a negative end", async () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                await expect(file.slice(0, -3).text()).resolves.toBe(
                    "hello wo",
                );
            });

            test("Should return size 0 when start is greater than size", () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                expect(file.slice(100).size).toBe(0);
            });

            test("Should return size 0 when start is greater than end", () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                expect(file.slice(5, 0).size).toBe(0);
            });

            test("Should slice multiple Blobs and strings correctly", async () => {
                const file = new LazyFile(
                    [
                        new Blob(["  hello "], { type: "text/plain" }),
                        "world",
                        new Blob(["!", "  "], { type: "text/plain" }),
                        "extra stuff",
                    ],
                    "hello.txt",
                    { type: "text/plain" },
                );

                expect(file.size).toBe(27);
                await expect(file.slice(2, -13).text()).resolves.toBe(
                    "hello world!",
                );
            });

            test("Should set the content type", () => {
                const file = new LazyFile(["hello world"], "hello.txt");

                expect(file.slice(0, 5, "text/plain").type).toBe("text/plain");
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

            const file = new LazyFile(content, "hello.txt");

            expect(file.size).toBe(5);
            expect(onRead).not.toHaveBeenCalled();
            await expect(file.text()).resolves.toBe("hello");
            expect(onRead).toHaveBeenCalledOnce();
        });
    },
);
