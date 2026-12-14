import { S3Client } from "@aws-sdk/client-s3";
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
    vi,
} from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { s3Provider } from "@/infra/s3-provider/_module-exports.js";
import { S3Server } from "@/test-utilities/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);

describe("function: s3Provider", { tags: ["S3", "Implementations"] }, () => {
    const server = new S3Server();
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

    afterEach(() => {
        vi.restoreAllMocks();
    });

    test(
        "Should resolve an S3 client",
        async () => {
            const { s3 } = container.registerProvider(
                s3Provider(server.getSettings()),
            );

            await container.init();

            const client = container.resolveOrFail(s3);

            expect(client).toBeInstanceOf(S3Client);

            await container.deInit();
        },
        timeout.toMilliseconds(),
    );

    test(
        "Should not destroy the S3 client before deinit by default",
        async () => {
            const destroySpy = vi.spyOn(S3Client.prototype, "destroy");
            const { s3 } = container.registerProvider(
                s3Provider(server.getSettings()),
            );

            await container.init();
            container.resolveOrFail(s3);
            await container.deInit();

            expect(destroySpy).not.toHaveBeenCalled();
        },
        timeout.toMilliseconds(),
    );

    test(
        "Should destroy the S3 client before deinit when destroyOnDeInit is true",
        async () => {
            const destroySpy = vi.spyOn(S3Client.prototype, "destroy");
            const { s3 } = container.registerProvider(
                s3Provider({
                    ...server.getSettings(),
                    destroyOnDeInit: true,
                }),
            );

            await container.init();
            container.resolveOrFail(s3);
            await container.deInit();

            expect(destroySpy).toHaveBeenCalledTimes(1);
        },
        timeout.toMilliseconds(),
    );
});
