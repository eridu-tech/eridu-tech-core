import { randomUUID } from "node:crypto";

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
import { SftpFileStorageAdapter } from "@/file-storage/implementations/adapters/sftp-file-storage-adapter/sftp-file-storage-adapter.js";
import { sftpFileStorageProvider } from "@/file-storage/implementations/adapters/sftp-file-storage-provider/sftp-file-storage.provider.js";
import { sftpPool } from "@/infra/sftp-pool/sftp-pool.js";
import { SftpServer } from "@/test-utilities/_module.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type SftpClient from "ssh2-sftp-client";

import type { IGenericPool } from "@/generic-pool/contracts/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: sftpFileStorageProvider",
    { tags: ["SFTP", "Implementations", "FileStorage"] },
    () => {
        const server = new SftpServer();
        let pool: IGenericPool<SftpClient>;
        let container: Container;

        beforeAll(async () => {
            await server.init();
            pool = sftpPool({
                connectionSettings: server.getSettings(),
            });
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await pool.close();
            await server.deInit();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a SFTP file storage adapter",
            async () => {
                const poolToken = container.registerValue({
                    label: "pool",
                    value: pool,
                });
                const { sftpFileStorage } = container.registerProvider(
                    sftpFileStorageProvider({ pool: poolToken }),
                );

                await container.init();

                const adapter = container.resolveOrFail(sftpFileStorage);
                const key = randomUUID();
                await adapter.put(
                    key,
                    createFileAdapterContent(encode("content")),
                );

                expect(adapter).toBeInstanceOf(SftpFileStorageAdapter);
                expect(await adapter.exists(key)).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
