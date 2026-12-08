/**
 * @module HttpRouter
 */

import { describe, expect, test, vi } from "vitest";

import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";
import { collectAsync } from "@/test-utilities/functions/_module.js";

describe(
    "class: HttpFile",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        describe("property: name", () => {
            test("Should delegate to the underlying File.name", () => {
                const file = new File(["hello world"], "document.pdf", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const nameSpy = vi.spyOn(file, "name", "get");
                const httpFile = new HttpFile(file);

                const result = httpFile.name;

                expect(nameSpy).toHaveBeenCalled();
                expect(result).toBe("document.pdf");
            });

            test("Should return an empty string when the file has no name", () => {
                const file = new File(["hello world"], "", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                expect(httpFile.name).toBe("");
            });

            test("Should preserve special characters in the file name", () => {
                const file = new File(["hello world"], "résumé (final).pdf", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                expect(httpFile.name).toBe("résumé (final).pdf");
            });
        });

        describe("property: contentType", () => {
            test("Should return the file's MIME type", () => {
                const file = new File(["hello world"], "image.png", {
                    type: "image/png",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                expect(httpFile.contentType).toBe("image/png");
            });

            test("Should return an empty string when the content type is not set", () => {
                const file = new File(["hello world"], "data.bin", {
                    type: "",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                expect(httpFile.contentType).toBe("");
            });
        });

        describe("property: lastModified", () => {
            test("Should return a Date from the file's lastModified timestamp", () => {
                const file = new File(["hello world"], "test.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const lmSpy = vi.spyOn(file, "lastModified", "get");
                const httpFile = new HttpFile(file);

                const result = httpFile.lastModified;

                expect(lmSpy).toHaveBeenCalled();
                expect(result).toBeInstanceOf(Date);
                expect(result.getTime()).toBe(1000);
            });
        });

        describe("property: fileSize", () => {
            test("Should return a FileSize from FileSize.fromBytes", () => {
                const file = new File(["hello"], "data.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const fromBytesSpy = vi.spyOn(FileSize, "fromBytes");
                const httpFile = new HttpFile(file);

                const result = httpFile.fileSize;

                expect(fromBytesSpy).toHaveBeenCalledWith(5);
                expect(result).toBeInstanceOf(FileSize);
                expect(result.toBytes()).toBe(5);
            });

            test("Should return FileSize of zero for an empty file", () => {
                const file = new File([""], "empty.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                expect(httpFile.fileSize.toBytes()).toBe(0);
            });
        });

        describe("method: asText", () => {
            test("Should delegate to file.text() and return a string", async () => {
                const file = new File(["hello world"], "test.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const textSpy = vi.spyOn(file, "text");
                const httpFile = new HttpFile(file);

                const text = await httpFile.asText();

                expect(textSpy).toHaveBeenCalledTimes(1);
                expect(text).toBe("hello world");
            });

            test("Should return an empty string for an empty file", async () => {
                const file = new File([""], "empty.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                const text = await httpFile.asText();
                expect(text).toBe("");
            });

            test("Should handle unicode content", async () => {
                const content = "こんにちは世界";
                const file = new File([content], "unicode.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                const text = await httpFile.asText();
                expect(text).toBe(content);
            });
        });

        describe("method: asBytes", () => {
            test("Should delegate to file.bytes() and return Uint8Array", async () => {
                const file = new File(["hello"], "test.bin", {
                    type: "application/octet-stream",
                    lastModified: 1000,
                });
                const bytesSpy = vi.spyOn(file, "bytes");
                const httpFile = new HttpFile(file);

                const bytes = await httpFile.asBytes();

                expect(bytesSpy).toHaveBeenCalledTimes(1);
                expect(bytes).toBeInstanceOf(Uint8Array);
                expect(new TextDecoder().decode(bytes)).toBe("hello");
            });

            test("Should return an empty Uint8Array for an empty file", async () => {
                const file = new File([""], "empty.bin", {
                    type: "application/octet-stream",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                const bytes = await httpFile.asBytes();
                expect(bytes).toBeInstanceOf(Uint8Array);
                expect(bytes.length).toBe(0);
            });
        });

        describe("method: asArrayBuffer", () => {
            test("Should delegate to file.arrayBuffer()", async () => {
                const file = new File(["data"], "test.bin", {
                    type: "application/octet-stream",
                    lastModified: 1000,
                });
                const abSpy = vi.spyOn(file, "arrayBuffer");
                const httpFile = new HttpFile(file);

                const buffer = await httpFile.asArrayBuffer();

                expect(abSpy).toHaveBeenCalledTimes(1);
                expect(buffer).toBeInstanceOf(ArrayBuffer);
                expect(buffer.byteLength).toBe(4);
            });

            test("Should return an empty ArrayBuffer for an empty file", async () => {
                const file = new File([""], "empty.bin", {
                    type: "application/octet-stream",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                const buffer = await httpFile.asArrayBuffer();
                expect(buffer.byteLength).toBe(0);
            });
        });

        describe("method: asReadableStream", () => {
            test("Should delegate to file.stream() and return a ReadableStream", async () => {
                const file = new File(["streaming content"], "stream.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const streamSpy = vi.spyOn(file, "stream");
                const httpFile = new HttpFile(file);

                const stream = httpFile.asReadableStream();

                expect(streamSpy).toHaveBeenCalledTimes(1);
                expect(stream).toBeInstanceOf(ReadableStream);
                const reader = stream.getReader();
                const { value, done } = await reader.read();
                expect(done).toBe(false);
                expect(new TextDecoder().decode(value)).toBe(
                    "streaming content",
                );
            });
        });

        describe("method: asFile", () => {
            test("Should return the underlying File object", () => {
                const file = new File(["hello world"], "original.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                expect(httpFile.asFile()).toBe(file);
            });

            test("Should return the File with correct properties preserved", () => {
                const file = new File(["content"], "myfile.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);
                const returned = httpFile.asFile();
                expect(returned.name).toBe("myfile.txt");
                expect(returned.type).toBe("text/plain");
            });
        });

        describe("Symbol.asyncIterator", () => {
            test("Should delegate to file.stream() for async iteration", async () => {
                const content = "line1\nline2\nline3";
                const file = new File([content], "lines.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const streamSpy = vi.spyOn(file, "stream");
                const httpFile = new HttpFile(file);

                const chunks = await collectAsync(httpFile);

                expect(streamSpy).toHaveBeenCalled();
                const fullText = chunks
                    .map((c) => new TextDecoder().decode(c))
                    .join("");
                expect(fullText).toBe(content);
            });

            test("Should yield at least one chunk even for small files", async () => {
                const file = new File(["x"], "small.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const httpFile = new HttpFile(file);

                const chunks = await collectAsync(httpFile);

                expect(chunks.length).toBeGreaterThanOrEqual(1);
            });
        });
    },
);
