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
import { UnableToAcquireError } from "@/generic-pool/contracts/_module-exports.js";
import { QueuePool } from "@/generic-pool/implementations/_module-exports.js";
import { sftpProvider } from "@/infra/sftp-provider/_module-exports.js";
import { SftpServer } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe(
    "function: sftpProvider",
    { tags: ["SFTP", "Implementations"] },
    () => {
        const server = new SftpServer();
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
            "Should resolve a pool of connected SFTP clients",
            async () => {
                const { sftp } = container.registerProvider(
                    sftpProvider({
                        connectionSettings: server.getSettings(),
                    }),
                );

                await container.init();

                const pool = container.resolveOrFail(sftp);

                await expect(
                    pool.run((client) => client.cwd()),
                ).resolves.toEqual(expect.any(String));

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );

        test(
            "Should reuse the same client across runs",
            async () => {
                const { sftp } = container.registerProvider(
                    sftpProvider({
                        connectionSettings: server.getSettings(),
                        poolFactory: (resourceFactory) =>
                            new QueuePool(resourceFactory, {
                                maxResources: 1,
                            }),
                    }),
                );

                await container.init();

                const pool = container.resolveOrFail(sftp);

                const first = await pool.run((client) => client);
                const second = await pool.run((client) => client);

                expect(second).toBe(first);

                await container.deInit();
            },
            timeout.toMilliseconds(),
        );

        test(
            "Should close the pool before deinit",
            async () => {
                const { sftp } = container.registerProvider(
                    sftpProvider({
                        connectionSettings: server.getSettings(),
                    }),
                );

                await container.init();

                const pool = container.resolveOrFail(sftp);

                await pool.run((client) => client.cwd());
                await container.deInit();

                await expect(pool.acquireOrFail()).rejects.toThrow(
                    UnableToAcquireError,
                );
            },
            timeout.toMilliseconds(),
        );
    },
);
