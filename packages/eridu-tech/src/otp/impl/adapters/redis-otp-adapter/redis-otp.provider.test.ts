import { Redis } from "ioredis";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    RedisOtpAdapter,
    redisOtpProvider,
} from "@/otp/impl/adapters/redis-otp-adapter/_module-exports.js";

describe("function: redisOtpProvider", { tags: ["Memory", "Impl", "Otp"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Redis otp adapter", async () => {
        const client = new Redis({ lazyConnect: true });
        const databaseToken = container.registerValue({
            label: "redis",
            value: client,
        });
        const { redisOtp } = container.registerProvider(
            redisOtpProvider({
                database: databaseToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(redisOtp);

        expect(adapter).toBeInstanceOf(RedisOtpAdapter);

        await container.deInit();
        client.disconnect();
    });
});
