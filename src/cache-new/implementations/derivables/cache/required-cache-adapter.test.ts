import { beforeEach, describe, expect, test, vi } from "vitest";

import { MemoryCacheAdapter } from "@/cache-new/implementations/adapters/memory-cache-adapter/_module-exports.js";
import { RequiredCacheAdapter } from "@/cache-new/implementations/derivables/cache/_module.js";
import { cacheAdapterTestSuite } from "@/cache-new/implementations/test-utilities/_module-exports.js";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";

class MinimalCacheAdapter<TType> implements ICacheAdapter<TType> {
    readonly #memory = new MemoryCacheAdapter<TType>();

    get(key: string): Promise<TType | null> {
        return this.#memory.get(key);
    }

    put(key: string, value: TType, ttl: Date | null): Promise<void> {
        return this.#memory.put(key, value, ttl);
    }

    removeMany(keys: Array<string>): Promise<void> {
        return this.#memory.removeMany(keys);
    }

    removeByPrefix(prefix: string): Promise<void> {
        return this.#memory.removeByPrefix(prefix);
    }
}

describe(
    "class: RequiredCacheAdapter",
    { tags: ["Memory", "Derivables", "Implementations", "Cache"] },
    () => {
        beforeEach(() => {
            vi.clearAllMocks();
            vi.restoreAllMocks();
        });
        describe("adapter with native getAndRemove and getOrPut", () => {
            cacheAdapterTestSuite({
                createAdapter: () =>
                    new RequiredCacheAdapter(new MemoryCacheAdapter()),
                includeGetAndRemove: true,
                includeGetOrPut: true,
                test,
                beforeEach,
                expect,
                describe,
            });

            test("Should delegate to the adapter native getAndRemove", async () => {
                const adapter = new MemoryCacheAdapter<string>();
                const spy = vi.spyOn(adapter, "getAndRemove");
                const required = new RequiredCacheAdapter(adapter);
                await adapter.put("myKey", "value", null);

                await expect(required.getAndRemove("myKey")).resolves.toBe(
                    "value",
                );
                expect(spy).toHaveBeenCalledExactlyOnceWith("myKey");
            });
            test("Should delegate to the adapter native getOrPut", async () => {
                const adapter = new MemoryCacheAdapter<string>();
                const spy = vi.spyOn(adapter, "getOrPut");
                const required = new RequiredCacheAdapter(adapter);

                await expect(
                    required.getOrPut("myKey", "value", null),
                ).resolves.toBe("value");
                expect(spy).toHaveBeenCalledExactlyOnceWith(
                    "myKey",
                    "value",
                    null,
                );
            });
        });

        describe("adapter without native getAndRemove and getOrPut", () => {
            cacheAdapterTestSuite({
                createAdapter: () =>
                    new RequiredCacheAdapter(new MinimalCacheAdapter()),
                includeGetAndRemove: true,
                includeGetOrPut: true,
                test,
                beforeEach,
                expect,
                describe,
            });
            test("Should fall back to get and removeMany in getAndRemove", async () => {
                const adapter = new MinimalCacheAdapter<string>();
                const getSpy = vi.spyOn(adapter, "get");
                const removeManySpy = vi.spyOn(adapter, "removeMany");
                const required = new RequiredCacheAdapter(adapter);
                await adapter.put("myKey", "value", null);

                await expect(required.getAndRemove("myKey")).resolves.toBe(
                    "value",
                );
                expect(getSpy).toHaveBeenCalledWith("myKey");
                expect(removeManySpy).toHaveBeenCalledWith(["myKey"]);
                await expect(required.get("myKey")).resolves.toBeNull();
            });
            test("Should not remove the key when getAndRemove misses", async () => {
                const adapter = new MinimalCacheAdapter<string>();
                const removeManySpy = vi.spyOn(adapter, "removeMany");
                const required = new RequiredCacheAdapter(adapter);

                await expect(
                    required.getAndRemove("myKey"),
                ).resolves.toBeNull();
                expect(removeManySpy).not.toHaveBeenCalled();
            });
            test("Should fall back to get and put in getOrPut", async () => {
                const adapter = new MinimalCacheAdapter<string>();
                const putSpy = vi.spyOn(adapter, "put");
                const required = new RequiredCacheAdapter(adapter);

                await expect(
                    required.getOrPut("myKey", "value", null),
                ).resolves.toBe("value");
                expect(putSpy).toHaveBeenCalledWith("myKey", "value", null);
                await expect(required.get("myKey")).resolves.toBe("value");
            });
            test("Should not overwrite an existing value in getOrPut", async () => {
                const adapter = new MinimalCacheAdapter<string>();
                const required = new RequiredCacheAdapter(adapter);
                await adapter.put("myKey", "existing", null);

                await expect(
                    required.getOrPut("myKey", "value", null),
                ).resolves.toBe("existing");
                await expect(required.get("myKey")).resolves.toBe("existing");
            });
        });
    },
);
