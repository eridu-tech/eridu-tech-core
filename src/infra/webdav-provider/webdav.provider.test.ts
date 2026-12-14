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
import { webdavProvider } from "@/infra/webdav-provider/_module-exports.js";
import { WebdavServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: webdavProvider",
    { tags: ["WebDAV", "Implementations"] },
    () => {
        const server = new WebdavServer();
        let container: Container;

        beforeAll(async () => {
            await server.init();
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
            "Should resolve a WebDAV client",
            async () => {
                const { url, username, password } = server.getSettings();
                const { webdav } = container.registerProvider(
                    webdavProvider({
                        url,
                        options: {
                            username,
                            password,
                        },
                    }),
                );

                await container.init();

                const client = container.resolveOrFail(webdav);

                await expect(
                    client.getDirectoryContents("/"),
                ).resolves.toBeInstanceOf(Array);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );
    },
);
