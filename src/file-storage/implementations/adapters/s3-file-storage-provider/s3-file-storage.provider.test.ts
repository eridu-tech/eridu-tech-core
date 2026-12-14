import { randomUUID } from "node:crypto";

import { S3Client } from "@aws-sdk/client-s3";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { S3FileStorageAdapter } from "@/file-storage/implementations/adapters/s3-file-storage-adapter/s3-file-storage-adapter.js";
import { s3FileStorageProvider } from "@/file-storage/implementations/adapters/s3-file-storage-provider/s3-file-storage.provider.js";
import { S3Server } from "@/test-utilities/_module.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

const BUCKET = "files";

describe(
    "function: s3FileStorageProvider",
    { tags: ["S3", "Implementations", "FileStorage"] },
    () => {
        const server = new S3Server({ BUCKET });
        let client: S3Client;
        let container: Container;

        beforeAll(async () => {
            await server.init();
            client = new S3Client(server.getSettings());
        }, timeout.toMilliseconds());

        afterAll(async () => {
            client.destroy();
            await server.deInit();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a S3 file storage adapter",
            async () => {
                const clientToken = container.registerValue({
                    label: S3Client.name,
                    value: client,
                });
                const { s3FileStorage } = container.registerProvider(
                    s3FileStorageProvider({
                        client: clientToken,
                        bucket: BUCKET,
                    }),
                );

                await container.init();

                const adapter = container.resolveOrFail(s3FileStorage);
                const key = randomUUID();
                await adapter.put(
                    key,
                    createFileAdapterContent(encode("content")),
                );

                expect(adapter).toBeInstanceOf(S3FileStorageAdapter);
                expect(await adapter.exists(key)).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
