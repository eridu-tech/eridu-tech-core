import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NoOpCacheAdapter } from "@/cache/implementations/adapters/no-op-cache-adapter/_module-exports.js";
import { withCacheJitter } from "@/cache/implementations/plugins/with-cache-jitter/with-cache-jitter.js";
import { enhanceFactory } from "@/middleware/implementations/enhance-factory/enhance-factory.js";
import { useFactory } from "@/middleware/implementations/use-factory/_module.js";
import { withPluginFactory } from "@/middleware/implementations/with-plugin-factory/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { ICacheAdapter } from "@/cache/contracts/_module-exports.js";

class NoOpCacheAdapterWithGetOrAdd extends NoOpCacheAdapter<string> {
    override getOrPut(_key: string, valueToAdd: string, _ttl: Date | null): Promise<string> {
        return Promise.resolve(valueToAdd);
    }
}

describe(
    "function: withCacheJitter",
    { tags: ["Memory", "Plugins", "Implementations", "Cache"] },
    () => {
        const adapter = new NoOpCacheAdapter<string>();
        const adapterWithGetOrAdd = new NoOpCacheAdapterWithGetOrAdd();
        const withPlugin = withPluginFactory(enhanceFactory(useFactory()));

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        describe("method: put", () => {
            test("Should apply jitter to TTL", async () => {
                const spy = vi.spyOn(adapter, "put");
                const mathRandom = vi.fn<() => number>().mockReturnValue(0.3);

                const enhanced = withPlugin(
                    adapter,
                    withCacheJitter({
                        defaultJitter: 0.5,
                        internalMathRandom: mathRandom,
                    }),
                );

                const ttl = TimeSpan.fromMinutes(1).toEndDate();
                const expectedMs = (1 - 0.5 * 0.3) * ttl.getTime();

                await enhanced.put("myKey", "value", ttl);

                expect(spy).toHaveBeenCalledExactlyOnceWith<Parameters<ICacheAdapter["put"]>>(
                    "myKey",
                    "value",
                    new Date(expectedMs),
                );
            });
            test("Should not apply jitter when TTL is null", async () => {
                const spy = vi.spyOn(adapter, "put");
                const mathRandom = vi.fn<() => number>().mockReturnValue(0.5);

                const enhanced = withPlugin(
                    adapter,
                    withCacheJitter({ internalMathRandom: mathRandom }),
                );

                await enhanced.put("myKey", "value", null);

                expect(spy).toHaveBeenCalledWith<Parameters<ICacheAdapter["put"]>>(
                    "myKey",
                    "value",
                    null,
                );
                expect(mathRandom).not.toHaveBeenCalled();
            });
        });

        describe("method: getOrPut", () => {
            test("Should apply jitter to TTL", async () => {
                const spy = vi.spyOn(adapterWithGetOrAdd, "getOrPut");
                const mathRandom = vi.fn<() => number>().mockReturnValue(0.3);

                const enhanced = withPlugin(
                    adapterWithGetOrAdd,
                    withCacheJitter({
                        defaultJitter: 0.5,
                        internalMathRandom: mathRandom,
                    }),
                );

                const ttl = TimeSpan.fromMinutes(1).toEndDate();
                const expectedMs = (1 - 0.5 * 0.3) * ttl.getTime();

                await enhanced.getOrPut("myKey", "value", ttl);

                expect(spy).toHaveBeenCalledExactlyOnceWith<
                    Parameters<Required<ICacheAdapter>["getOrPut"]>
                >("myKey", "value", new Date(expectedMs));
            });
            test("Should not apply jitter when TTL is null", async () => {
                const spy = vi.spyOn(adapterWithGetOrAdd, "getOrPut");
                const mathRandom = vi.fn<() => number>().mockReturnValue(0.5);

                const enhanced = withPlugin(
                    adapterWithGetOrAdd,
                    withCacheJitter({ internalMathRandom: mathRandom }),
                );

                await enhanced.getOrPut("myKey", "value", null);

                expect(spy).toHaveBeenCalledWith<Parameters<Required<ICacheAdapter>["getOrPut"]>>(
                    "myKey",
                    "value",
                    null,
                );
                expect(mathRandom).not.toHaveBeenCalled();
            });
        });
    },
);
