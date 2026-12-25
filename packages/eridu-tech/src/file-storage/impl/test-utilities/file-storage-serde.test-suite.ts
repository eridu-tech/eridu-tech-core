import {
    encode,
    isBytesArrayEqualityTester,
} from "@/test-utilities/impl/core/functions/_module.js";

import type { IFile, IFileStorage } from "@/file-storage/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { beforeEach, ExpectStatic, SuiteAPI, TestAPI } from "vite-plus/test";

/**
 * Settings used by {@link fileStorageSerdeTestSuite} to register the shared `vitest` tests for the serde behavior of a custom {@link IFileStorage} implementation.
 */
export type FileStorageSerdeTestSuiteSettings = {
    /**
     * Assertion function used by the generated tests.
     */
    expect: ExpectStatic;
    /**
     * Test registration function used to declare individual test cases.
     */
    test: TestAPI;
    /**
     * Suite registration function used to group related test cases.
     */
    describe: SuiteAPI;
    /**
     * Hook registration function used to prepare the storage and serde before every test.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates the file storage under test together with the serde paired with it.
     * Called once before every test, so each test starts with fresh instances.
     */
    createFileStorage: () => Promisable<{
        /**
         * File storage whose file instances are serialized and deserialized by the tests.
         */
        fileStorage: IFileStorage;
        /**
         * Serde used to serialize and deserialize the `IFile` instances returned by `fileStorage`.
         */
        serde: ISerde;
    }>;
};

/**
 * The `fileStorageSerdeTestSuite` function simplifies the process of testing the serde behavior of your custom implementation of {@link IFileStorage | `IFileStorage`} with `vitest`.
 */
export function fileStorageSerdeTestSuite(settings: FileStorageSerdeTestSuiteSettings): void {
    const { expect, test, describe, createFileStorage, beforeEach: beforeEach_ } = settings;

    let fileStorage: IFileStorage;
    let serde: ISerde;

    describe("IFileStorage serde tests:", () => {
        expect.addEqualityTesters([isBytesArrayEqualityTester]);
        beforeEach_(async () => {
            const { fileStorage: fileStorage_, serde: serde_ } = await createFileStorage();
            fileStorage = fileStorage_;
            serde = serde_;
        });
        test("Should allow get data from a deserialized file instance", async () => {
            const file = fileStorage.create("a.txt");
            const data = encode("CONTENT");
            await file.put({ data });
            const deserializedFile = serde.deserialize<IFile>(serde.serialize(file));

            const retrievedData = await deserializedFile.getBytes();

            expect(retrievedData).toEqual(data);
        });
        test("Should allow update data on a deserialized file instance", async () => {
            const file = fileStorage.create("a.txt");
            const data = encode("CONTENT");
            await file.put({ data });
            const deserializedFile = serde.deserialize<IFile>(serde.serialize(file));

            const newData = encode("NEW_CONTENT");
            await deserializedFile.put({
                data: newData,
            });
            const retrievedData = await deserializedFile.getBytes();

            expect(retrievedData).toEqual(newData);
        });
        test("Should allow put data on a deserialized file instance", async () => {
            const file = fileStorage.create("a.txt");
            const data = encode("CONTENT");
            await file.put({ data });
            const deserializedFile = serde.deserialize<IFile>(serde.serialize(file));

            const newData = encode("NEW_CONTENT");
            await deserializedFile.put({
                data: newData,
            });
            const retrievedData = await deserializedFile.getBytes();

            expect(retrievedData).toEqual(newData);
        });
        test("Should allow remove data on a deserialized file instance", async () => {
            const file = fileStorage.create("a.txt");
            const data = encode("CONTENT");
            await file.put({ data });
            const deserializedFile = serde.deserialize<IFile>(serde.serialize(file));

            await deserializedFile.remove();
            const retrievedData = await deserializedFile.getBytes();

            expect(retrievedData).toBeNull();
        });
    });
}
