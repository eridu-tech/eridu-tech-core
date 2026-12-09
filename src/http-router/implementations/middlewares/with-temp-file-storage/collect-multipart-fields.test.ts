/**
 * @module HttpRouter
 */

import { MaxPartsExceededError } from "@remix-run/multipart-parser/future";
import { beforeEach, describe, expect, test } from "vitest";

import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import { TempFileNotFoundHttpError } from "@/http-router/contracts/_module-exports.js";
import { ToTempFileStorageAdapter } from "@/http-router/implementations/adapters/to-temp-file-storage-adapter/_module-exports.js";
import { collectMultipartFields } from "@/http-router/implementations/middlewares/with-temp-file-storage/collect-multipart-fields.js";
import { LazyFile } from "@/lazy-file/_module-export.js";

import type { MemoryFile } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import type { ITempFileStorageAdapter } from "@/http-router/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

const BOUNDARY = "test-boundary";

type MultipartPart = {
    headers: Array<string>;
    content: string;
};

function createMultipartBody(parts: Array<MultipartPart>): string {
    const lines: Array<string> = [];
    for (const part of parts) {
        lines.push(`--${BOUNDARY}`);
        lines.push(...part.headers);
        lines.push("");
        lines.push(part.content);
    }
    lines.push(`--${BOUNDARY}--`);
    lines.push("");
    return lines.join("\r\n");
}

function createFileIdGenerator(): InvocableFn<[], string> {
    let nextId = 0;
    return () => {
        nextId += 1;
        return `file-${String(nextId)}`;
    };
}

function createTextPart(name: string, content: string): MultipartPart {
    return {
        headers: [`Content-Disposition: form-data; name="${name}"`],
        content,
    };
}

function createFilePart(
    name: string | undefined,
    fileName: string,
    content: string,
    mediaType = "text/plain",
    contentLength: number | null = content.length,
): MultipartPart {
    const disposition =
        name === undefined
            ? `Content-Disposition: form-data; filename="${fileName}"`
            : `Content-Disposition: form-data; name="${name}"; filename="${fileName}"`;
    const headers = [disposition, `Content-Type: ${mediaType}`];
    if (contentLength !== null) {
        headers.push(`Content-Length: ${String(contentLength)}`);
    }
    return { headers, content };
}

function createNoNameTextPart(content: string): MultipartPart {
    return {
        headers: ["Content-Disposition: form-data"],
        content,
    };
}

describe(
    "function: collectMultipartFields",
    { tags: ["Memory", "Middlewares", "Implementations", "HttpRouter"] },
    () => {
        let adapter: ITempFileStorageAdapter;
        let map: Map<string, MemoryFile>;
        beforeEach(() => {
            map = new Map();
            adapter = new ToTempFileStorageAdapter(
                new MemoryFileStorageAdapter(map),
            );
        });

        test("Should return an empty array when the request has no parts", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect(result).toEqual([]);
            expect(map.size).toBe(0);
        });

        test("Should collect text fields in order", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createTextPart("first", "1"),
                        createTextPart("second", "2"),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect(result).toEqual([
                ["first", "1"],
                ["second", "2"],
            ]);
        });

        test("Should not write text fields to the adapter", async () => {
            await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([createTextPart("first", "1")]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect(map.size).toBe(0);
        });

        test("Should create a LazyFile for a file part", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart("upload", "hello.txt", "hello"),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect(result[0]?.[0]).toBe("upload");
            const file = result[0]?.[1] as LazyFile;
            expect(file).toBeInstanceOf(LazyFile);
            expect(file).toBeInstanceOf(File);
            expect(file.name).toBe("upload");
            expect(file.type).toBe("text/plain");
            expect(file.size).toBe(5);
            await expect(file.text()).resolves.toBe("hello");
        });

        test("Should write the file part body to the adapter under the generated id", async () => {
            await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart("upload", "hello.txt", "hello"),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            const stored = map.get("file-1_upload_hello.txt");
            expect(stored?.metadata.contentType).toBe("text/plain");
            expect(Array.from(stored?.data ?? [])).toEqual([
                104, 101, 108, 108, 111,
            ]);
        });

        test("Should default a missing field name to a generated id", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([createNoNameTextPart("value")]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect(result).toEqual([["file-1", "value"]]);
        });

        test("Should use the part filename as the LazyFile name when the part has no name", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart(undefined, "hello.txt", "hello"),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect(result[0]?.[0]).toBe("file-1");
            const file = result[0]?.[1] as LazyFile;
            expect(file.name).toBe("hello.txt");
            expect(map.has("file-2__hello.txt")).toBe(true);
        });

        test("Should use the actual content length as the file byte length when Content-Length is missing", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart(
                            "upload",
                            "hello.txt",
                            "hello",
                            "text/plain",
                            null,
                        ),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            const file = result[0]?.[1] as LazyFile;
            expect(file.size).toBe(5);
            await expect(file.text()).resolves.toBe("hello");
        });

        test("Should use the part media type as the file type", async () => {
            const result = await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart(
                            "upload",
                            "data.bin",
                            "\u0000",
                            "application/octet-stream",
                            1,
                        ),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            const file = result[0]?.[1] as LazyFile;
            expect(file.type).toBe("application/octet-stream");
        });

        test("Should create unique file ids for multiple files", async () => {
            await collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart("first", "a.txt", "a"),
                        createFilePart("second", "b.txt", "b"),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
            });

            expect([...map.keys()]).toEqual([
                "file-1_first_a.txt",
                "file-2_second_b.txt",
            ]);
        });

        test("Should throw TempFileNotFoundHttpError when the stored file is missing", async () => {
            const missingAdapter: ITempFileStorageAdapter = {
                putStream: () => Promise.resolve(),
                getStream: () => Promise.resolve(null),
                clear: () => Promise.resolve(),
            };

            const promise = collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart("first", "a.txt", "a"),
                    ]),
                }),
                adapter: missingAdapter,
                createFileId: createFileIdGenerator(),
            });

            await expect(promise).rejects.toBeInstanceOf(
                TempFileNotFoundHttpError,
            );
        });

        test("Should pass the temp file id to the TempFileNotFoundHttpError", async () => {
            const missingAdapter: ITempFileStorageAdapter = {
                putStream: () => Promise.resolve(),
                getStream: () => Promise.resolve(null),
                clear: () => Promise.resolve(),
            };

            const promise = collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createFilePart("first", "a.txt", "a"),
                    ]),
                }),
                adapter: missingAdapter,
                createFileId: createFileIdGenerator(),
            });

            await expect(promise).rejects.toMatchObject({
                fileName: "file-1_first_a.txt",
            });
        });

        test("Should pass multipartSettings to the parser", async () => {
            const promise = collectMultipartFields({
                request: new Request("https://example.com/upload", {
                    method: "POST",
                    headers: {
                        "content-type": `multipart/form-data; boundary=${BOUNDARY}`,
                    },
                    body: createMultipartBody([
                        createTextPart("first", "1"),
                        createTextPart("second", "2"),
                    ]),
                }),
                adapter,
                createFileId: createFileIdGenerator(),
                multipartSettings: { maxParts: 1 },
            });

            await expect(promise).rejects.toBeInstanceOf(MaxPartsExceededError);
        });
    },
);
