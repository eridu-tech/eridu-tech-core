import { RedisContainer } from "@testcontainers/redis";
import { Cluster, Redis } from "ioredis";
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    test,
} from "vitest";

import { removeRedisKeysByPrefix } from "@/redis-utilities/remove-redis-keys-by-prefix/_module.js";
import { RedisClusterServer } from "@/test-utilities/servers/redis-cluster-server/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { StartedRedisContainer } from "@testcontainers/redis";

const timeout = TimeSpan.fromMinutes(3);

describe(
    "function: removeRedisKeysByPrefix",
    { tags: ["Redis", "Utilities"] },
    () => {
        describe("standalone Redis", () => {
            let client: Redis;
            let startedContainer: StartedRedisContainer;

            beforeAll(async () => {
                startedContainer = await new RedisContainer(
                    "redis:7.4.2",
                ).start();
                client = new Redis(startedContainer.getConnectionUrl());
            }, timeout.toMilliseconds());

            beforeEach(async () => {
                await client.flushall();
            });

            afterAll(async () => {
                await client.quit();
                await startedContainer.stop();
            }, timeout.toMilliseconds());

            test("Should remove all keys when the prefix is empty", async () => {
                await client.set("key", "1");
                await client.set("{tag}key", "2");

                await removeRedisKeysByPrefix(client, "");

                expect(await client.keys("*")).toEqual([]);
            });

            test("Should remove sharded keys when useShardingKey is true", async () => {
                await client.set("key:1", "1");
                await client.set("{key:2}", "2");
                await client.set("other:1", "3");

                await removeRedisKeysByPrefix(client, "key:", true);

                expect(await client.keys("*")).toEqual(["other:1"]);
            });

            test("Should not remove sharded keys when useShardingKey is false", async () => {
                await client.set("key:1", "1");
                await client.set("{key:2}", "2");
                await client.set("other:1", "3");

                await removeRedisKeysByPrefix(client, "key:", false);

                expect((await client.keys("*")).sort()).toEqual([
                    "other:1",
                    "{key:2}",
                ]);
            });

            test("Should remove matching keys when the hash tag is at the start of the prefix", async () => {
                await client.set("{tag}one", "1");
                await client.set("{tag}two", "2");
                await client.set("{other}one", "3");
                await client.set("one{tag}", "4");

                await removeRedisKeysByPrefix(client, "{tag}");

                expect((await client.keys("*")).sort()).toEqual([
                    "one{tag}",
                    "{other}one",
                ]);
            });

            test("Should remove matching keys when the hash tag is at the end of the prefix", async () => {
                await client.set("prefix{tag}one", "1");
                await client.set("prefix{tag}two", "2");
                await client.set("prefix{other}one", "3");

                await removeRedisKeysByPrefix(client, "prefix{tag}");

                expect(await client.keys("*")).toEqual(["prefix{other}one"]);
            });

            test("Should remove matching keys when the hash tag is in the middle of the prefix", async () => {
                await client.set("pre{tag}postone", "1");
                await client.set("pre{tag}posttwo", "2");
                await client.set("pre{other}postone", "3");

                await removeRedisKeysByPrefix(client, "pre{tag}post");

                expect(await client.keys("*")).toEqual(["pre{other}postone"]);
            });

            test("Should not remove any keys when the prefix with a hash tag does not match", async () => {
                await client.set("pre{tag}other", "1");
                await client.set("pre{other}post", "2");
                await client.set("{pre{tag}post}key", "3");

                await removeRedisKeysByPrefix(client, "pre{tag}post");

                expect((await client.keys("*")).sort()).toEqual([
                    "pre{other}post",
                    "pre{tag}other",
                    "{pre{tag}post}key",
                ]);
            });
        });

        describe("Redis cluster", () => {
            let cluster: Cluster;
            const clusterServer = new RedisClusterServer();

            beforeAll(async () => {
                await clusterServer.init();
                const { nodes, natMap } = clusterServer.getSettings();
                cluster = new Cluster(nodes, { natMap });
                await cluster.ping();
            }, timeout.toMilliseconds());

            beforeEach(async () => {
                await Promise.all(
                    cluster
                        .nodes("master")
                        .map(async (node) => await node.flushdb()),
                );
            });

            afterAll(async () => {
                await cluster.quit();
                await clusterServer.deInit();
            }, timeout.toMilliseconds());

            test("Should remove keys across different hash slots", async () => {
                const keys = Array.from(
                    { length: 100 },
                    (_, index) => `multi-slot:{tag-${String(index)}}:key`,
                );
                for (const key of keys) {
                    await cluster.set(key, "1");
                }
                await cluster.set("other-key", "1");

                await removeRedisKeysByPrefix(cluster, "multi-slot:");

                for (const key of keys) {
                    expect(await cluster.exists(key)).toBe(0);
                }
                expect(await cluster.exists("other-key")).toBe(1);
            });

            test("Should remove sharded keys across different hash slots", async () => {
                const keys = Array.from(
                    { length: 100 },
                    (_, index) => `{sharded:${String(index)}}`,
                );
                for (const key of keys) {
                    await cluster.set(key, "1");
                }
                await cluster.set("{other}key", "1");

                await removeRedisKeysByPrefix(cluster, "sharded:", true);

                for (const key of keys) {
                    expect(await cluster.exists(key)).toBe(0);
                }
                expect(await cluster.exists("{other}key")).toBe(1);
            });

            test("Should remove all keys across masters when the prefix is empty", async () => {
                const keys = Array.from(
                    { length: 100 },
                    (_, index) => `{all-${String(index)}}`,
                );
                for (const key of keys) {
                    await cluster.set(key, "1");
                }

                await removeRedisKeysByPrefix(cluster, "");

                for (const key of keys) {
                    expect(await cluster.exists(key)).toBe(0);
                }
            });

            test("Should not remove sharded keys when useShardingKey is false", async () => {
                await cluster.set("key:1", "1");
                await cluster.set("{key:2}", "2");
                await cluster.set("other:1", "3");

                await removeRedisKeysByPrefix(cluster, "key:", false);

                expect(await cluster.exists("key:1")).toBe(0);
                expect(await cluster.exists("{key:2}")).toBe(1);
                expect(await cluster.exists("other:1")).toBe(1);
            });
        });
    },
);
