import { RedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { RedisOttAdapter } from "@/ott/impl/adapters/redis-ott-adapter/_module-exports.js";
import { ottAdapterTestSuite } from "@/ott/impl/test-utilities/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { StartedRedisContainer } from "@testcontainers/redis";

const timeout = TimeSpan.fromMinutes(2);
describe("class: RedisOttAdapter", { tags: ["Redis", "Adapters", "Impl", "Ott"] }, () => {
    let client: Redis;
    let startedContainer: StartedRedisContainer;
    let adapter: RedisOttAdapter;

    beforeAll(async () => {
        startedContainer = await new RedisContainer("redis:7.4.2").start();
        client = new Redis(startedContainer.getConnectionUrl(), {
            lazyConnect: true,
        });
        await client.connect();
    }, timeout.toMilliseconds());
    beforeEach(async () => {
        await client.flushdb();
        adapter = new RedisOttAdapter({ database: client });
        adapter.init();
    });
    afterAll(async () => {
        await client.quit();
        await startedContainer.stop();
    }, timeout.toMilliseconds());

    ottAdapterTestSuite({
        createAdapter: () => adapter,
        test,
        beforeEach,
        expect,
        describe,
    });
});
