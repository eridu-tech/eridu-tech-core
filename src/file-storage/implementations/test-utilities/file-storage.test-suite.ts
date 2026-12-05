/**
 * @module FileStorage
 */

import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { KeyNotFoundFileError } from "@/file-storage/contracts/_module-exports.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-file.js";
import {
    createStream,
    encode,
    isBytesArrayEqualityTester,
    resolveStream,
} from "@/test-utilities/functions/_module.js";

import type { beforeEach, ExpectStatic, SuiteAPI, TestAPI } from "vitest";

import type {
    FileMetadata,
    IFileStorage,
} from "@/file-storage/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/file-storage/test-utilities"`
 * @group TestUtilities
 */
export type FileStorageTestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    createFileStorage: () => Promisable<{
        fileStorage: IFileStorage;
        serde: ISerde;
    }>;
};

/**
 * The `fileStorageTestSuite` function simplifies the process of testing your custom implementation of {@link IFileStorage | `IFileStorage`} with `vitest`.
 *
 * IMPORT_PATH: `"eridu-tech/file-storage/test-utilities"`
 * @group TestUtilities
 */
export function fileStorageTestSuite(
    settings: FileStorageTestSuiteSettings,
): void {
    const {
        expect,
        test,
        createFileStorage,
        describe,
        beforeEach: beforeEach_,
    } = settings;
    let fileStorage: IFileStorage;
    beforeEach_(async () => {
        const { fileStorage: fileStorage_ } = await createFileStorage();
        fileStorage = fileStorage_;
    });

    describe("IFileStorage tests:", () => {
        expect.addEqualityTesters([isBytesArrayEqualityTester]);

        describe("Api tests:", () => {
            describe("method: getText", () => {
                test("Should return null when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = await fileStorage
                        .create(noneExistingKey)
                        .getText();

                    expect(result).toBeNull();
                });
                test("Should return text when key exists", async () => {
                    const key = "a";

                    const text = "CONTENT";
                    const data = encode(text);
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.getText();

                    expect(result).toEqual(text);
                });
            });
            describe("method: getTextOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = fileStorage
                        .create(noneExistingKey)
                        .getTextOrFail();

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return text when key exists", async () => {
                    const key = "a";

                    const text = "CONTENT";
                    const data = encode(text);
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.getTextOrFail();

                    expect(result).toEqual(text);
                });
            });
            describe("method: getBytes", () => {
                test("Should return null when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = await fileStorage
                        .create(noneExistingKey)
                        .getBytes();

                    expect(result).toBeNull();
                });
                test("Should return Uint8Array when key exists", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.getBytes();

                    expect(result).toEqual(data);
                });
            });
            describe("method: getBytesOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = fileStorage
                        .create(noneExistingKey)
                        .getBytesOrFail();

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return Uint8Array when key exists", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.getBytesOrFail();

                    expect(result).toEqual(data);
                });
            });
            describe("method: getArrayBuffer", () => {
                test("Should return null when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = await fileStorage
                        .create(noneExistingKey)
                        .getArrayBuffer();

                    expect(result).toBeNull();
                });
                test("Should return ArrayBuffer when key exists", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.getArrayBuffer();

                    expect(result).toEqual(data);
                });
            });
            describe("method: getArrayBufferOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = fileStorage
                        .create(noneExistingKey)
                        .getArrayBufferOrFail();

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return ArrayBuffer when key exists", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.getArrayBufferOrFail();

                    expect(result).toEqual(data);
                });
            });
            describe("method: getReadableStream", () => {
                test("Should return null when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = await fileStorage
                        .create(noneExistingKey)
                        .getReadableStream();

                    expect(result).toBeNull();
                });
                test("Should return Readable when key exists", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await resolveStream(
                        await file.getReadableStream(),
                    );

                    expect(result).toEqual(data);
                });
            });
            describe("method: getReadableStreamOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = fileStorage
                        .create(noneExistingKey)
                        .getReadableStreamOrFail();

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return Readable when key exists", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await resolveStream(
                        await file.getReadableStreamOrFail(),
                    );

                    expect(result).toEqual(data);
                });
            });
            describe("method: getMetadata", () => {
                test("Should return null when key does not exists", async () => {
                    const result = await fileStorage.create("a").getMetadata();

                    expect(result).toBeNull();
                });
                test("Should return initial metadata with a null updatedAt after add method", async () => {
                    const file = fileStorage.create("a.json");
                    const data = encode(JSON.stringify({ content: "CONTENT" }));
                    await file.put({ data });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return initial metadata with a null updatedAt after put method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after add method followed by update method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.put({
                        data: newData,
                        contentType: newContentType,
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after put method followed by update method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.put({
                        data: newData,
                        contentType: newContentType,
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after put overwrites an existing file", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.put({
                        data: newData,
                        contentType: newContentType,
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return initial metadata with a null updatedAt after putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return initial metadata with a null updatedAt after putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after putStream method followed by putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                        contentType: newContentType,
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after putStream method followed by putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                        contentType: newContentType,
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after putStream overwrites an existing file", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                        contentType: newContentType,
                    });
                    const result = await file.getMetadata();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
            });
            describe("method: getMetadataOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const result = fileStorage.create("a").getMetadataOrFail();

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return initial metadata with a null updatedAt after add method", async () => {
                    const file = fileStorage.create("a.json");
                    const data = encode(JSON.stringify({ content: "CONTENT" }));
                    await file.put({ data });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return initial metadata with a null updatedAt after put method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after add method followed by update method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.put({
                        data: newData,
                        contentType: newContentType,
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after put method followed by update method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.put({
                        data: newData,
                        contentType: newContentType,
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after put overwrites an existing file", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.put({ data });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.put({
                        data: newData,
                        contentType: newContentType,
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return initial metadata with a null updatedAt after putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return initial metadata with a null updatedAt after putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after putStream method followed by putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                        contentType: newContentType,
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after putStream method followed by putStream method", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                        contentType: newContentType,
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should return metadata with a valid updatedAt after putStream overwrites an existing file", async () => {
                    const data = encode("CONTENT");
                    const file = fileStorage.create("a.txt");
                    await file.putStream({
                        data: createStream(data),
                    });

                    const newContentType = "application/octet-stream";
                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                        contentType: newContentType,
                    });
                    const result = await file.getMetadataOrFail();

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: newContentType,
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
            });
            describe("method: exists", () => {
                test("Should return false when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = await fileStorage
                        .create(noneExistingKey)
                        .exists();

                    expect(result).toBe(false);
                });
                test("Should return true when key exists", async () => {
                    const key = "a";

                    const buffer = Buffer.from("CONTENT", "utf8");
                    const data = new Uint8Array(buffer);
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.exists();

                    expect(result).toBe(true);
                });
            });
            describe("method: missing", () => {
                test("Should return true when key does not exists", async () => {
                    const noneExistingKey = "a";

                    const result = await fileStorage
                        .create(noneExistingKey)
                        .missing();

                    expect(result).toBe(true);
                });
                test("Should return false when key exists", async () => {
                    const key = "a";

                    const buffer = Buffer.from("CONTENT", "utf8");
                    const data = new Uint8Array(buffer);
                    const file = fileStorage.create(key);
                    await file.put({ data });
                    const result = await file.missing();

                    expect(result).toBe(false);
                });
            });
            describe("method: put", () => {
                test("Should persist data when key doesnt exist", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });

                    const result = await file.getBytes();
                    expect(result).toEqual(data);
                });
                test("Should persist data when key exist", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });

                    const newData = encode("CONTENT");
                    await file.put({ data: newData });

                    const result = await file.getBytes();
                    expect(result).toEqual(newData);
                });
            });
            describe("method: putStream", () => {
                test("Should persist data when key doesnt exist", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.putStream({
                        data: createStream(data),
                    });

                    const result = await file.getBytes();
                    expect(result).toEqual(data);
                });
                test("Should persist data when key exist", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });

                    const newData = encode("CONTENT");
                    await file.putStream({
                        data: createStream(newData),
                    });

                    const result = await file.getBytes();
                    expect(result).toEqual(newData);
                });
            });
            describe("method: remove", () => {
                test("Should persit removal when key exist", async () => {
                    const key = "a";

                    const data = encode("CONTENT");
                    const file = fileStorage.create(key);
                    await file.put({ data });

                    await file.remove();

                    const result = await file.getBytes();
                    expect(result).toBeNull();
                });
            });
            describe("method: copy", () => {
                test("Should return false when source does not exists and destination does not exists", async () => {
                    const noneExistingSource = "a";
                    const noneExistingDestination = "c";

                    const result = await fileStorage
                        .create(noneExistingSource)
                        .copy(noneExistingDestination);

                    expect(result).toBe(false);
                });
                test("Should return false when source does not exists and destination exists", async () => {
                    const noneExistingSource = "a";

                    const destination = "c";
                    const data = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data,
                    });

                    const result = await fileStorage
                        .create(noneExistingSource)
                        .copy(destination);

                    expect(result).toBe(false);
                });
                test("Should return true when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data: destinationData,
                    });

                    const result = await sourceFile.copy(destination);

                    expect(result).toBe(true);
                });
                test("Should persist when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    const destinationFile = fileStorage.create(destination);
                    await destinationFile.put({
                        data: destinationData,
                    });

                    await sourceFile.copy(destination);

                    const result = await destinationFile.getBytes();
                    expect(result).toEqual(sourceData);
                });
                test("Should return true when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const result = await sourceFile.copy(destination);

                    expect(result).toBe(true);
                });
                test("Should persist data when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    await sourceFile.copy(destination);

                    const result = await fileStorage
                        .create(destination)
                        .getBytes();
                    expect(result).toEqual(sourceData);
                });
            });
            describe("method: copyOrFail", () => {
                test("Should throw KeyNotFoundFileError when source does not exists and destination does not exists", async () => {
                    const noneExistingSource = "a";
                    const noneExistingDestination = "c";

                    const result = fileStorage
                        .create(noneExistingSource)
                        .copyOrFail(noneExistingDestination);

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should throw KeyNotFoundFileError when source does not exists and destination exists", async () => {
                    const noneExistingSource = "a";

                    const destination = "c";
                    const data = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data,
                    });

                    const result = fileStorage
                        .create(noneExistingSource)
                        .copyOrFail(destination);

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should not throw error when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data: destinationData,
                    });

                    const result = sourceFile.copyOrFail(destination);

                    await expect(result).resolves.toBeUndefined();
                });
                test("Should persist when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    const destinationFile = fileStorage.create(destination);
                    await destinationFile.put({
                        data: destinationData,
                    });

                    await sourceFile.copyOrFail(destination);

                    const result = await destinationFile.getBytes();
                    expect(result).toEqual(sourceData);
                });
                test("Should not throw error when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const result = sourceFile.copyOrFail(destination);

                    await expect(result).resolves.toBeUndefined();
                });
                test("Should persist data when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    await sourceFile.copyOrFail(destination);

                    const result = await fileStorage
                        .create(destination)
                        .getBytes();
                    expect(result).toEqual(sourceData);
                });
            });
            describe("method: move", () => {
                test("Should return false when source does not exists and destination does not exists", async () => {
                    const noneExistingSource = "a";
                    const noneExistingDestination = "c";

                    const result = await fileStorage
                        .create(noneExistingSource)
                        .move(noneExistingDestination);

                    expect(result).toBe(false);
                });
                test("Should return false when source does not exists and destination exists", async () => {
                    const noneExistingSource = "a";

                    const destination = "c";
                    const data = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data,
                    });

                    const result = await fileStorage
                        .create(noneExistingSource)
                        .move(destination);

                    expect(result).toBe(false);
                });
                test("Should return true when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data: destinationData,
                    });

                    const result = await sourceFile.move(destination);

                    expect(result).toBe(true);
                });
                test("Should persist when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    const destinationFile = fileStorage.create(destination);
                    await destinationFile.put({
                        data: destinationData,
                    });

                    await sourceFile.move(destination);

                    const result = await destinationFile.getBytes();
                    expect(result).toEqual(sourceData);
                });
                test("Should return true when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const result = await sourceFile.move(destination);

                    expect(result).toBe(true);
                });
                test("Should persist data when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    await sourceFile.move(destination);

                    const result = await fileStorage
                        .create(destination)
                        .getBytes();
                    expect(result).toEqual(sourceData);
                });
                test("Should remove source when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    await sourceFile.move(destination);

                    const result = await sourceFile.getBytes();
                    expect(result).toBeNull();
                });
            });
            describe("method: moveOrFail", () => {
                test("Should throw KeyNotFoundFileError when source does not exists and destination does not exists", async () => {
                    const noneExistingSource = "a";
                    const noneExistingDestination = "c";

                    const result = fileStorage
                        .create(noneExistingSource)
                        .moveOrFail(noneExistingDestination);

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should throw KeyNotFoundFileError when source does not exists and destination exists", async () => {
                    const noneExistingSource = "a";

                    const destination = "c";
                    const data = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data,
                    });

                    const result = fileStorage
                        .create(noneExistingSource)
                        .moveOrFail(destination);

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should not throw error when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    await fileStorage.create(destination).put({
                        data: destinationData,
                    });

                    const result = sourceFile.moveOrFail(destination);

                    await expect(result).resolves.toBeUndefined();
                });
                test("Should persist when source exists and destination exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const destinationData = encode("CONTENT");
                    const destinationFile = fileStorage.create(destination);
                    await destinationFile.put({
                        data: destinationData,
                    });

                    await sourceFile.moveOrFail(destination);

                    const result = await destinationFile.getBytes();
                    expect(result).toEqual(sourceData);
                });
                test("Should not throw error when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    const result = sourceFile.moveOrFail(destination);

                    await expect(result).resolves.toBeUndefined();
                });
                test("Should persist data when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    await sourceFile.moveOrFail(destination);

                    const result = await fileStorage
                        .create(destination)
                        .getBytes();
                    expect(result).toEqual(sourceData);
                });
                test("Should remove source when source exists and destination does not exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    const sourceFile = fileStorage.create(source);
                    await sourceFile.put({
                        data: sourceData,
                    });

                    const destination = "c";
                    await sourceFile.moveOrFail(destination);

                    const result = await sourceFile.getBytes();
                    expect(result).toBeNull();
                });
            });
            describe("method: removeMany", () => {
                test("Should persist removal of the keys that exists", async () => {
                    const fileA = fileStorage.create("a");
                    await fileA.put({
                        data: encode("CONTENT_A"),
                    });

                    const fileB = fileStorage.create("b");
                    await fileB.put({
                        data: encode("CONTENT_B"),
                    });

                    const dataC = encode("CONTENT_C");
                    const fileC = fileStorage.create("c");
                    await fileC.put({
                        data: dataC,
                    });

                    await fileStorage.removeMany(["a", "b"]);

                    const result = [
                        await fileA.getBytes(),
                        await fileB.getBytes(),
                        await fileC.getBytes(),
                    ];
                    expect(result).toEqual([null, null, dataC]);
                });
                test("Should persist removal when given a single key", async () => {
                    const fileA = fileStorage.create("a");
                    await fileA.put({
                        data: encode("CONTENT_A"),
                    });
                    const dataB = encode("CONTENT_B");
                    const fileB = fileStorage.create("b");
                    await fileB.put({
                        data: dataB,
                    });

                    await fileStorage.removeMany("a");

                    const result = [
                        await fileA.getBytes(),
                        await fileB.getBytes(),
                    ];
                    expect(result).toEqual([null, dataB]);
                });
                test("Should persist removal when given many keys", async () => {
                    const fileA = fileStorage.create("a");
                    await fileA.put({
                        data: encode("CONTENT_A"),
                    });
                    const fileB = fileStorage.create("b");
                    await fileB.put({
                        data: encode("CONTENT_B"),
                    });
                    const dataC = encode("CONTENT_C");
                    const fileC = fileStorage.create("c");
                    await fileC.put({
                        data: dataC,
                    });

                    await fileStorage.removeMany(["a", "b"]);

                    const result = [
                        await fileA.getBytes(),
                        await fileB.getBytes(),
                        await fileC.getBytes(),
                    ];
                    expect(result).toEqual([null, null, dataC]);
                });
                test("Should persist removal when given a set of keys", async () => {
                    const fileA = fileStorage.create("a");
                    await fileA.put({
                        data: encode("CONTENT_A"),
                    });
                    const dataB = encode("CONTENT_B");
                    const fileB = fileStorage.create("b");
                    await fileB.put({
                        data: dataB,
                    });

                    await fileStorage.removeMany(new Set(["a"]));

                    const result = [
                        await fileA.getBytes(),
                        await fileB.getBytes(),
                    ];
                    expect(result).toEqual([null, dataB]);
                });
            });
            describe("method: saveHttpFiles", () => {
                test("Should persist a single http file under its name", async () => {
                    const name = "a.txt";
                    const text = "CONTENT";
                    const httpFile = new HttpFile(
                        new File([text], name, { type: "text/plain" }),
                    );

                    await fileStorage.saveHttpFiles(httpFile);

                    const result = await fileStorage.create(name).getBytes();
                    expect(result).toEqual(encode(text));
                });
                test("Should persist the contentType and fileSize of the http file", async () => {
                    const name = "a.txt";
                    const text = "CONTENT";
                    const httpFile = new HttpFile(
                        new File([text], name, { type: "text/plain" }),
                    );

                    await fileStorage.saveHttpFiles(httpFile);

                    const result = await fileStorage.create(name).getMetadata();
                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "text/plain",
                        fileSize: FileSize.fromBytes(encode(text).byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
                test("Should persist all http files when given an array", async () => {
                    const httpFiles = [
                        new HttpFile(
                            new File(["CONTENT_A"], "a.txt", {
                                type: "text/plain",
                            }),
                        ),
                        new HttpFile(
                            new File(["CONTENT_B"], "b.txt", {
                                type: "text/plain",
                            }),
                        ),
                    ];

                    await fileStorage.saveHttpFiles(httpFiles);

                    const results = [
                        await fileStorage.create("a.txt").getBytes(),
                        await fileStorage.create("b.txt").getBytes(),
                    ];
                    expect(results).toEqual([
                        encode("CONTENT_A"),
                        encode("CONTENT_B"),
                    ]);
                });
                test("Should overwrite the existing file with the same name", async () => {
                    const name = "a.txt";
                    await fileStorage
                        .create(name)
                        .put({ data: encode("OLD_CONTENT") });
                    const httpFile = new HttpFile(
                        new File(["NEW_CONTENT"], name, { type: "text/plain" }),
                    );

                    await fileStorage.saveHttpFiles(httpFile);

                    const result = await fileStorage.create(name).getBytes();
                    expect(result).toEqual(encode("NEW_CONTENT"));
                });
            });
            describe("method: clear", () => {
                test("Should remove all the keys", async () => {
                    const fileA = fileStorage.create("a");
                    await fileA.put({
                        data: encode("CONTENT_A"),
                    });
                    const fileB = fileStorage.create("b");
                    await fileB.put({
                        data: encode("CONTENT_B"),
                    });
                    const fileC = fileStorage.create("c");
                    await fileC.put({
                        data: encode("CONTENT_c"),
                    });
                    const fileD = fileStorage.create("d");
                    await fileD.put({
                        data: encode("CONTENT_d"),
                    });

                    await fileStorage.clear();

                    const results = [
                        await fileA.getBytes(),
                        await fileB.getBytes(),
                        await fileC.getBytes(),
                        await fileD.getBytes(),
                    ];
                    expect(results).toEqual([null, null, null, null]);
                });
            });
        });

        describe("Flat api tests:", () => {
            describe("method: getText", () => {
                test("Should return null when key does not exists", async () => {
                    const result = await fileStorage.getText("a");

                    expect(result).toBeNull();
                });
                test("Should return text when key exists", async () => {
                    const key = "a";
                    const text = "CONTENT";
                    await fileStorage.put(key, { data: encode(text) });

                    const result = await fileStorage.getText(key);

                    expect(result).toEqual(text);
                });
            });
            describe("method: getTextOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const result = fileStorage.getTextOrFail("a");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return text when key exists", async () => {
                    const key = "a";
                    const text = "CONTENT";
                    await fileStorage.put(key, { data: encode(text) });

                    const result = await fileStorage.getTextOrFail(key);

                    expect(result).toEqual(text);
                });
            });
            describe("method: getBytes", () => {
                test("Should return null when key does not exists", async () => {
                    const result = await fileStorage.getBytes("a");

                    expect(result).toBeNull();
                });
                test("Should return Uint8Array when key exists", async () => {
                    const key = "a";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getBytes(key);

                    expect(result).toEqual(data);
                });
            });
            describe("method: getBytesOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const result = fileStorage.getBytesOrFail("a");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return Uint8Array when key exists", async () => {
                    const key = "a";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getBytesOrFail(key);

                    expect(result).toEqual(data);
                });
            });
            describe("method: getArrayBuffer", () => {
                test("Should return null when key does not exists", async () => {
                    const result = await fileStorage.getArrayBuffer("a");

                    expect(result).toBeNull();
                });
                test("Should return ArrayBuffer when key exists", async () => {
                    const key = "a";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getArrayBuffer(key);

                    expect(result).toEqual(data);
                });
            });
            describe("method: getArrayBufferOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const result = fileStorage.getArrayBufferOrFail("a");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return ArrayBuffer when key exists", async () => {
                    const key = "a";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getArrayBufferOrFail(key);

                    expect(result).toEqual(data);
                });
            });
            describe("method: getReadableStream", () => {
                test("Should return null when key does not exists", async () => {
                    const result = await fileStorage.getReadableStream("a");

                    expect(result).toBeNull();
                });
                test("Should return Readable when key exists", async () => {
                    const key = "a";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await resolveStream(
                        await fileStorage.getReadableStream(key),
                    );

                    expect(result).toEqual(data);
                });
            });
            describe("method: getReadableStreamOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const result = fileStorage.getReadableStreamOrFail("a");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return Readable when key exists", async () => {
                    const key = "a";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await resolveStream(
                        await fileStorage.getReadableStreamOrFail(key),
                    );

                    expect(result).toEqual(data);
                });
            });
            describe("method: getMetadata", () => {
                test("Should return null when key does not exists", async () => {
                    const result = await fileStorage.getMetadata("a");

                    expect(result).toBeNull();
                });
                test("Should return metadata when key exists", async () => {
                    const key = "a.txt";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getMetadata(key);

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
            });
            describe("method: getMetadataOrFail", () => {
                test("Should throw KeyNotFoundFileError when key does not exists", async () => {
                    const result = fileStorage.getMetadataOrFail("a");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should return metadata when key exists", async () => {
                    const key = "a.txt";
                    const data = encode("CONTENT");
                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getMetadataOrFail(key);

                    expect(result).toEqual({
                        etag: expect.any(String) as string,
                        contentType: "application/octet-stream",
                        fileSize: FileSize.fromBytes(data.byteLength),
                        updatedAt: expect.any(Date) as Date,
                    } satisfies FileMetadata);
                });
            });
            describe("method: exists", () => {
                test("Should return false when key does not exists", async () => {
                    const result = await fileStorage.exists("a");

                    expect(result).toBe(false);
                });
                test("Should return true when key exists", async () => {
                    const key = "a";
                    await fileStorage.put(key, { data: encode("CONTENT") });

                    const result = await fileStorage.exists(key);

                    expect(result).toBe(true);
                });
            });
            describe("method: missing", () => {
                test("Should return true when key does not exists", async () => {
                    const result = await fileStorage.missing("a");

                    expect(result).toBe(true);
                });
                test("Should return false when key exists", async () => {
                    const key = "a";
                    await fileStorage.put(key, { data: encode("CONTENT") });

                    const result = await fileStorage.missing(key);

                    expect(result).toBe(false);
                });
            });
            describe("method: put", () => {
                test("Should persist data when key doesnt exist", async () => {
                    const key = "a";
                    const data = encode("CONTENT");

                    await fileStorage.put(key, { data });

                    const result = await fileStorage.getBytes(key);
                    expect(result).toEqual(data);
                });
                test("Should persist data when key exist", async () => {
                    const key = "a";
                    await fileStorage.put(key, {
                        data: encode("OLD_CONTENT"),
                    });
                    const newData = encode("NEW_CONTENT");

                    await fileStorage.put(key, { data: newData });

                    const result = await fileStorage.getBytes(key);
                    expect(result).toEqual(newData);
                });
            });
            describe("method: putStream", () => {
                test("Should persist data when key doesnt exist", async () => {
                    const key = "a";
                    const data = encode("CONTENT");

                    await fileStorage.putStream(key, {
                        data: createStream(data),
                    });

                    const result = await fileStorage.getBytes(key);
                    expect(result).toEqual(data);
                });
                test("Should persist data when key exist", async () => {
                    const key = "a";
                    await fileStorage.put(key, { data: encode("CONTENT") });
                    const newData = encode("NEW_CONTENT");

                    await fileStorage.putStream(key, {
                        data: createStream(newData),
                    });

                    const result = await fileStorage.getBytes(key);
                    expect(result).toEqual(newData);
                });
            });
            describe("method: copy", () => {
                test("Should return false when source does not exists", async () => {
                    const result = await fileStorage.copy("a", "c");

                    expect(result).toBe(false);
                });
                test("Should return true when source exists", async () => {
                    const source = "a";
                    await fileStorage.put(source, { data: encode("CONTENT") });

                    const result = await fileStorage.copy(source, "c");

                    expect(result).toBe(true);
                });
                test("Should persist data when source exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    await fileStorage.put(source, { data: sourceData });
                    const destination = "c";

                    await fileStorage.copy(source, destination);

                    const result = await fileStorage.getBytes(destination);
                    expect(result).toEqual(sourceData);
                });
            });
            describe("method: copyOrFail", () => {
                test("Should throw KeyNotFoundFileError when source does not exists", async () => {
                    const result = fileStorage.copyOrFail("a", "c");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should persist data when source exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    await fileStorage.put(source, { data: sourceData });
                    const destination = "c";

                    await fileStorage.copyOrFail(source, destination);

                    const result = await fileStorage.getBytes(destination);
                    expect(result).toEqual(sourceData);
                });
            });
            describe("method: move", () => {
                test("Should return false when source does not exists", async () => {
                    const result = await fileStorage.move("a", "c");

                    expect(result).toBe(false);
                });
                test("Should return true when source exists", async () => {
                    const source = "a";
                    await fileStorage.put(source, { data: encode("CONTENT") });

                    const result = await fileStorage.move(source, "c");

                    expect(result).toBe(true);
                });
                test("Should persist data and remove source when source exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    await fileStorage.put(source, { data: sourceData });
                    const destination = "c";

                    await fileStorage.move(source, destination);

                    const result = [
                        await fileStorage.getBytes(source),
                        await fileStorage.getBytes(destination),
                    ];
                    expect(result).toEqual([null, sourceData]);
                });
            });
            describe("method: moveOrFail", () => {
                test("Should throw KeyNotFoundFileError when source does not exists", async () => {
                    const result = fileStorage.moveOrFail("a", "c");

                    await expect(result).rejects.toThrow(KeyNotFoundFileError);
                });
                test("Should persist data and remove source when source exists", async () => {
                    const source = "a";
                    const sourceData = encode("CONTENT");
                    await fileStorage.put(source, { data: sourceData });
                    const destination = "c";

                    await fileStorage.moveOrFail(source, destination);

                    const result = [
                        await fileStorage.getBytes(source),
                        await fileStorage.getBytes(destination),
                    ];
                    expect(result).toEqual([null, sourceData]);
                });
            });
        });
    });
}
