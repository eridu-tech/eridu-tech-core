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
import { FtpFileStorageAdapter } from "@/file-storage/implementations/adapters/ftp-file-storage-adapter/ftp-file-storage-adapter.js";
import { ftpFileStorageProvider } from "@/file-storage/implementations/adapters/ftp-file-storage-provider/ftp-file-storage.provider.js";
import { ftpPool } from "@/infra/ftp-pool/ftp-pool.js";
import { FtpServer } from "@/test-utilities/_module.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { Client } from "basic-ftp";

import type { IGenericPool } from "@/generic-pool/contracts/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: ftpFileStorageProvider",
    { tags: ["FTP", "Implementations", "FileStorage"] },
    () => {
        const server = new FtpServer();
        let pool: IGenericPool<Client>;
        let container: Container;

        beforeAll(async () => {
            await server.init();
            pool = ftpPool({
                accessSettings: server.getSettings(),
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
            "Should register and resolve a FTP file storage adapter",
            async () => {
                const poolToken = container.registerValue({
                    label: "pool",
                    value: pool,
                });
                const { ftpFileStorage } = container.registerProvider(
                    ftpFileStorageProvider({ pool: poolToken }),
                );

                await container.init();

                const adapter = container.resolveOrFail(ftpFileStorage);
                const key = randomUUID();
                await adapter.put(
                    key,
                    createFileAdapterContent(encode("content")),
                );

                expect(adapter).toBeInstanceOf(FtpFileStorageAdapter);
                expect(await adapter.exists(key)).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
