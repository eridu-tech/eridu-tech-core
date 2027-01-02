import { RedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { RedisOtpAdapter } from "@/otp/impl/adapters/redis-otp-adapter/_module-exports.js";
import { otpAdapterTestSuite } from "@/otp/impl/test-utilities/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { StartedRedisContainer } from "@testcontainers/redis";

const timeout = TimeSpan.fromMinutes(2);
describe("class: RedisOtpAdapter", { tags: ["Redis", "Adapters", "Impl", "Otp"] }, () => {
    let client: Redis;
    let startedContainer: StartedRedisContainer;
    let adapter: RedisOtpAdapter;

    beforeAll(async () => {
        startedContainer = await new RedisContainer("redis:7.4.2").start();
        client = new Redis(startedContainer.getConnectionUrl(), {
            lazyConnect: true,
        });
        await client.connect();
    }, timeout.toMilliseconds());
    beforeEach(async () => {
        await client.flushdb();
        adapter = new RedisOtpAdapter({ database: client });
        adapter.init();
    });
    afterAll(async () => {
        await client.quit();
        await startedContainer.stop();
    }, timeout.toMilliseconds());

    otpAdapterTestSuite({
        createAdapter: () => adapter,
        test,
        beforeEach,
        expect,
        describe,
    });
});
