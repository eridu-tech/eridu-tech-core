import { randomUUID } from "node:crypto";

import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";
import { createClient } from "webdav";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { WebdavFileStorageAdapter } from "@/file-storage/implementations/adapters/webdav-file-storage-adapter/webdav-file-storage-adapter.js";
import { webdavFileStorageProvider } from "@/file-storage/implementations/adapters/webdav-file-storage-provider/webdav-file-storage.provider.js";
import { WebdavServer } from "@/test-utilities/_module.js";
import {
    createFileAdapterContent,
    encode,
} from "@/test-utilities/functions/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { WebDAVClient } from "webdav";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: webdavFileStorageProvider",
    { tags: ["WebDAV", "Implementations", "FileStorage"] },
    () => {
        const server = new WebdavServer();
        let client: WebDAVClient;
        let container: Container;

        beforeAll(async () => {
            await server.init();
            const { url, username, password } = server.getSettings();
            client = createClient(url, {
                username,
                password,
            });
        }, timeout.toMilliseconds());

        afterAll(async () => {
            await server.deInit();
        }, timeout.toMilliseconds());

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test(
            "Should register and resolve a WebDAV file storage adapter",
            async () => {
                const clientToken = container.registerValue({
                    label: "client",
                    value: client,
                });
                const { webdavFileStorage } = container.registerProvider(
                    webdavFileStorageProvider({ client: clientToken }),
                );

                await container.init();

                const adapter = container.resolveOrFail(webdavFileStorage);
                const key = randomUUID();
                await adapter.put(
                    key,
                    createFileAdapterContent(encode("content")),
                );

                expect(adapter).toBeInstanceOf(WebdavFileStorageAdapter);
                expect(await adapter.exists(key)).toBe(true);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
