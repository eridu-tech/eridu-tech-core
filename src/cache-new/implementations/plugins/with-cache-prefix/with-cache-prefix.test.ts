import { beforeEach, describe, expect, test, vi } from "vitest";

import { NoOpCacheAdapter } from "@/cache-new/implementations/adapters/no-op-cache-adapter/_module-exports.js";
import { withCachePrefix } from "@/cache-new/implementations/plugins/with-cache-prefix/with-cache-prefix.js";
import { enhanceFactory } from "@/middleware/implementations/enhance-factory/enhance-factory.js";
import { useFactory } from "@/middleware/implementations/use-factory/_module.js";
import { withPluginFactory } from "@/middleware/implementations/with-plugin-factory/_module.js";

import type { ICacheAdapter } from "@/cache-new/contracts/_module-exports.js";

class NoOpCacheAdapterWithOptionalMethods extends NoOpCacheAdapter {
    override getAndRemove(_key: string): Promise<unknown> {
        return Promise.resolve(null);
    }

    override getOrPut(
        _key: string,
        valueToAdd: unknown,
        _ttl: Date | null,
    ): Promise<unknown> {
        return Promise.resolve(valueToAdd);
    }
}

describe(
    "function: withCachePrefix",
    { tags: ["Memory", "Plugins", "Implementations", "Cache"] },
    () => {
        const adapter = new NoOpCacheAdapter();
        const adapterWithOptionalMethods =
            new NoOpCacheAdapterWithOptionalMethods();
        const prefix = "test-prefix:";
        const currentDate = new Date();
        const withPlugin = withPluginFactory(enhanceFactory(useFactory()));

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        describe("method: get", () => {
            test("Should prefix keys", async () => {
                const spy = vi.spyOn(adapter, "get");

                const enhanced = withPlugin(adapter, withCachePrefix(prefix));

                await enhanced.get("myKey");

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<ICacheAdapter["get"]>
                >(`${prefix}myKey`);
            });
        });
        describe("method: getAndRemove", () => {
            test("Should prefix keys", async () => {
                const spy = vi.spyOn(
                    adapterWithOptionalMethods,
                    "getAndRemove",
                );

                const enhanced = withPlugin(
                    adapterWithOptionalMethods,
                    withCachePrefix(prefix),
                );

                await enhanced.getAndRemove("myKey");

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<Required<ICacheAdapter>["getAndRemove"]>
                >(`${prefix}myKey`);
            });
        });
        describe("method: getOrPut", () => {
            test("Should prefix keys", async () => {
                const spy = vi.spyOn(adapterWithOptionalMethods, "getOrPut");

                const enhanced = withPlugin(
                    adapterWithOptionalMethods,
                    withCachePrefix(prefix),
                );

                await enhanced.getOrPut("myKey", "value", currentDate);

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<Required<ICacheAdapter>["getOrPut"]>
                >(`${prefix}myKey`, "value", currentDate);
            });
        });
        describe("method: put", () => {
            test("Should prefix keys", async () => {
                const spy = vi.spyOn(adapter, "put");

                const enhanced = withPlugin(adapter, withCachePrefix(prefix));

                await enhanced.put("myKey", "value", currentDate);

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<ICacheAdapter["put"]>
                >(`${prefix}myKey`, "value", currentDate);
            });
        });
        describe("method: removeByPrefix", () => {
            test("Should prefix keys", async () => {
                const spy = vi.spyOn(adapter, "removeByPrefix");

                const enhanced = withPlugin(adapter, withCachePrefix(prefix));

                await enhanced.removeByPrefix("myKey");

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<ICacheAdapter["removeByPrefix"]>
                >(`${prefix}myKey`);
            });
        });
        describe("method: removeMany", () => {
            test("Should prefix keys", async () => {
                const spy = vi.spyOn(adapter, "removeMany");

                const enhanced = withPlugin(adapter, withCachePrefix(prefix));

                await enhanced.removeMany(["key1", "key2"]);

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<ICacheAdapter["removeMany"]>
                >([`${prefix}key1`, `${prefix}key2`]);
            });
        });
    },
);
