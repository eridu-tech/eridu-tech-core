import { randomUUID } from "node:crypto";

import { RedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { RedisCacheAdapter } from "@/cache-new/implementations/adapters/redis-cache-adapter/_module-exports.js";
import { withCachePrefix } from "@/cache-new/implementations/plugins/_module-exports.js";
import { cacheAdapterTestSuite } from "@/cache-new/implementations/test-utilities/_module-exports.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/super-json-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedRedisContainer } from "@testcontainers/redis";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";

const timeout = TimeSpan.fromMinutes(2);
describe(
    "class: RedisCacheAdapter",
    { tags: ["Redis", "Adapters", "Implementations", "Cache"] },
    () => {
        let client: Redis;
        let startedContainer: StartedRedisContainer;
        let adapter: ICacheAdapter;
        const serde = new SuperJsonSerde();
        beforeAll(async () => {
            startedContainer = await new RedisContainer("redis:7.4.2").start();
            client = new Redis(startedContainer.getConnectionUrl());
        }, timeout.toMilliseconds());
        beforeEach(() => {
            const redisAdapter = new RedisCacheAdapter({
                database: client,
                serde,
            });
            redisAdapter.init();
            adapter = withPlugin(redisAdapter, withCachePrefix(randomUUID()));
        });
        afterAll(async () => {
            await client.quit();
            await startedContainer.stop();
        }, timeout.toMilliseconds());
        cacheAdapterTestSuite({
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
            includeGetAndRemove: true,
            includeGetOrPut: true,
        });

        describe("method: removeByPrefix", () => {
            test("Should treat a glob wildcard in the prefix as a literal character", async () => {
                await adapter.put("cache?b", 1, null);
                await adapter.put("cachea", 2, null);
                await adapter.put("cache/b", 3, null);

                await adapter.removeByPrefix("cache?");

                expect(await adapter.get("cache?b")).toBe(null);
                expect(await adapter.get("cachea")).toBe(2);
                expect(await adapter.get("cache/b")).toBe(3);
            });

            test("Should treat a backslash in the prefix as a literal character", async () => {
                await adapter.put("cache\\a", 1, null);
                await adapter.put("cachea", 2, null);

                await adapter.removeByPrefix("cache\\");

                expect(await adapter.get("cache\\a")).toBe(null);
                expect(await adapter.get("cachea")).toBe(2);
            });
        });

        describe("setting: useShardingKey", () => {
            test("Should wrap the key in a hash tag by default", async () => {
                const redisAdapter = new RedisCacheAdapter({
                    database: client,
                    serde,
                });
                redisAdapter.init();

                await redisAdapter.put("plain-lock", randomUUID(), null);

                expect(await client.exists("{plain-lock}")).toBe(1);
            });

            test("Should not wrap a key that already contains a hash tag", async () => {
                const redisAdapter = new RedisCacheAdapter({
                    database: client,
                    serde,
                });
                redisAdapter.init();

                await redisAdapter.put(
                    "prefix{tagged-lock}",
                    randomUUID(),
                    null,
                );

                expect(await client.exists("prefix{tagged-lock}")).toBe(1);
                expect(await client.exists("{prefix{tagged-lock}}")).toBe(0);
            });

            test("Should not wrap the key when it is disabled", async () => {
                const redisAdapter = new RedisCacheAdapter({
                    database: client,
                    serde,
                    useShardingKey: false,
                });
                redisAdapter.init();

                await redisAdapter.put("plain-lock-2", randomUUID(), null);

                expect(await client.exists("plain-lock-2")).toBe(1);
            });
        });
    },
);
