import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import {
    SHARED_LOCK_STATE,
    UnableToAcquireWriterLockError,
} from "@/shared-lock/contracts/_module-exports.js";
import { KyselySharedLockAdapter } from "@/shared-lock/implementations/adapters/kysely-shared-lock-adapter/_module-exports.js";
import { MemorySharedLockAdapter } from "@/shared-lock/implementations/adapters/memory-shared-lock-adapter/_module-exports.js";
import { SharedLockFactory } from "@/shared-lock/implementations/derivables/_module-exports.js";
import {
    sharedLockFactorySerdeTestSuite,
    sharedLockFactoryTestSuite,
} from "@/shared-lock/implementations/test-utilities/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { PluginFn } from "@/middleware/contracts/_module-exports.js";
import type { ISharedLock } from "@/shared-lock/contracts/_module-exports.js";
import type { KyselySharedLockTables } from "@/shared-lock/implementations/adapters/kysely-shared-lock-adapter/_module-exports.js";

describe(
    "class: SharedLockFactory",
    { tags: ["Memory", "Derivables", "Implementations", "SharedLock"] },
    () => {
        let suiteSerde: SuperJsonSerde;
        let suiteSharedLockFactory: SharedLockFactory;

        beforeEach(() => {
            suiteSerde = new SuperJsonSerde();
            suiteSharedLockFactory = new SharedLockFactory({
                serde: suiteSerde,
                adapter: new MemorySharedLockAdapter(),
            });
            suiteSharedLockFactory.init();
        });

        sharedLockFactoryTestSuite({
            createSharedLockFactory: () => ({
                sharedLockFactory: suiteSharedLockFactory,
                serde: suiteSerde,
            }),
            beforeEach,
            describe,
            expect,
            test,
            retry: 10,
        });

        sharedLockFactorySerdeTestSuite({
            createSharedLockFactory: () => ({
                sharedLockFactory: suiteSharedLockFactory,
                serde: suiteSerde,
            }),
            beforeEach,
            describe,
            expect,
            test,
        });

        describe("Serde tests:", () => {
            test("Should differentiate between different adapters", async () => {
                const serde = new SuperJsonSerde();
                const key = "a";
                const ttl = null;
                const limit = 4;

                const adapter1 = new MemorySharedLockAdapter();
                const sharedLockFactory1 = new SharedLockFactory({
                    adapter: adapter1,
                    serde,
                });
                sharedLockFactory1.init();
                const lock1 = sharedLockFactory1.create(key, { ttl, limit });

                await lock1.acquireWriter();

                const adapter2 = new KyselySharedLockAdapter({
                    database: new Kysely<KyselySharedLockTables>({
                        dialect: new SqliteDialect({
                            database: new Sqlite(":memory:"),
                        }),
                    }),
                });
                await adapter2.init();
                const sharedLockFactory2 = new SharedLockFactory({
                    adapter: adapter2,
                    serde,
                });
                sharedLockFactory2.init();
                const lock2 = sharedLockFactory2.create(key, { ttl, limit });

                const deserializeLock2 = serde.deserialize<ISharedLock>(
                    serde.serialize(lock2),
                );
                const result = await deserializeLock2.acquireWriter();

                expect(result).toBe(true);
            });
            test("Should differentiate between different serializationIds", async () => {
                const serde = new SuperJsonSerde();
                const key = "a";
                const ttl = null;
                const limit = 4;

                const sharedLockFactory1 = new SharedLockFactory({
                    adapter: new MemorySharedLockAdapter(),
                    serializationId: "adapter1",
                    serde,
                });
                sharedLockFactory1.init();
                const lock1 = sharedLockFactory1.create(key, { ttl, limit });

                await lock1.acquireWriter();

                const sharedLockFactory2 = new SharedLockFactory({
                    adapter: new MemorySharedLockAdapter(),
                    serializationId: "adapter2",
                    serde,
                });
                sharedLockFactory2.init();
                const lock2 = sharedLockFactory2.create(key, { ttl, limit });

                const deserializeLock2 = serde.deserialize<ISharedLock>(
                    serde.serialize(lock2),
                );
                const result = await deserializeLock2.acquireWriter();

                expect(result).toBe(true);
            });
            const KEY = "a";
            const TTL = TimeSpan.fromMinutes(1);
            const LIMIT = 1;

            function createPlugin(): PluginFn<ISharedLock> {
                return ({ enhance, instance }) => {
                    enhance(instance, "acquireWriter", async ({ next }) => {
                        return await next();
                    });
                };
            }

            test("Should preserve the key, id, ttl and limit of a wrapped shared lock", () => {
                const sharedLock = suiteSharedLockFactory.create(KEY, {
                    ttl: TTL,
                    limit: LIMIT,
                });
                const wrappedSharedLock = withPlugin(
                    sharedLock,
                    createPlugin(),
                );

                const deserializedSharedLock =
                    suiteSerde.deserialize<ISharedLock>(
                        suiteSerde.serialize(wrappedSharedLock),
                    );

                expect(deserializedSharedLock.key).toBe(KEY);
                expect(deserializedSharedLock.id).toBe(sharedLock.id);
                expect(deserializedSharedLock.limit).toBe(LIMIT);
                expect(deserializedSharedLock.ttl?.toMilliseconds()).toBe(
                    TTL.toMilliseconds(),
                );
            });
            test("Should preserve a null ttl of a wrapped shared lock", () => {
                const sharedLock = suiteSharedLockFactory.create(KEY, {
                    ttl: null,
                    limit: LIMIT,
                });
                const wrappedSharedLock = withPlugin(
                    sharedLock,
                    createPlugin(),
                );

                const deserializedSharedLock =
                    suiteSerde.deserialize<ISharedLock>(
                        suiteSerde.serialize(wrappedSharedLock),
                    );

                expect(deserializedSharedLock.key).toBe(KEY);
                expect(deserializedSharedLock.id).toBe(sharedLock.id);
                expect(deserializedSharedLock.ttl).toBeNull();
            });
            test("Should serialize a wrapped shared lock with an enhanced method and keep its state", async () => {
                const sharedLock = suiteSharedLockFactory.create(KEY, {
                    ttl: TTL,
                    limit: LIMIT,
                });
                const wrappedSharedLock = withPlugin(
                    sharedLock,
                    createPlugin(),
                );

                await expect(wrappedSharedLock.acquireWriter()).resolves.toBe(
                    true,
                );

                const deserializedSharedLock =
                    suiteSerde.deserialize<ISharedLock>(
                        suiteSerde.serialize(wrappedSharedLock),
                    );

                await expect(
                    deserializedSharedLock.getState(),
                ).resolves.toMatchObject({
                    type: SHARED_LOCK_STATE.WRITER_ACQUIRED,
                });
                await expect(
                    deserializedSharedLock.releaseWriter(),
                ).resolves.toBe(true);
            });
            test("Should preserve a wrapped shared lock when a custom serializationId is set", () => {
                const customSharedLockFactory = new SharedLockFactory({
                    adapter: new MemorySharedLockAdapter(),
                    serde: suiteSerde,
                    serializationId: "custom",
                });
                customSharedLockFactory.init();

                const sharedLock = customSharedLockFactory.create(KEY, {
                    ttl: TTL,
                    limit: LIMIT,
                });
                const wrappedSharedLock = withPlugin(
                    sharedLock,
                    createPlugin(),
                );

                const deserializedSharedLock =
                    suiteSerde.deserialize<ISharedLock>(
                        suiteSerde.serialize(wrappedSharedLock),
                    );

                expect(deserializedSharedLock.key).toBe(KEY);
                expect(deserializedSharedLock.id).toBe(sharedLock.id);
            });
        });
        describe("Unexpected adapter error handling:", () => {
            test("Should reject with UnableToAcquireWriterLockError when adapter acquireWriter fails", async () => {
                const unexpectedError = new Error("Unexpected adapter error");
                const adapter = new MemorySharedLockAdapter();
                vi.spyOn(adapter, "acquireWriter").mockRejectedValue(
                    unexpectedError,
                );
                const sharedLockFactory = new SharedLockFactory({ adapter });
                sharedLockFactory.init();

                const promise = sharedLockFactory
                    .create("a", { ttl: null, limit: 1 })
                    .acquireWriter();

                await expect(promise).rejects.toThrow(
                    UnableToAcquireWriterLockError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToAcquireWriterLockError when deserialized lock acquireWriter fails", async () => {
                const serde = new SuperJsonSerde();
                const unexpectedError = new Error("Unexpected adapter error");
                const adapter = new MemorySharedLockAdapter();
                vi.spyOn(adapter, "acquireWriter").mockRejectedValue(
                    unexpectedError,
                );
                const sharedLockFactory = new SharedLockFactory({
                    adapter,
                    serde,
                });
                sharedLockFactory.init();

                const deserializedLock = serde.deserialize<ISharedLock>(
                    serde.serialize(
                        sharedLockFactory.create("a", { ttl: null, limit: 1 }),
                    ),
                );
                const promise = deserializedLock.acquireWriter();

                await expect(promise).rejects.toThrow(
                    UnableToAcquireWriterLockError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });
    },
);
