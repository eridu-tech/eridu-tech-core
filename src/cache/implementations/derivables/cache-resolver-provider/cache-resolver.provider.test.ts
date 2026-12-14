import { beforeEach, describe, expect, test } from "vitest";

import { NoOpCacheAdapter } from "@/cache/implementations/adapters/no-op-cache-adapter/_module-exports.js";
import { CacheResolver } from "@/cache/implementations/derivables/cache-resolver/_module.js";
import { cacheResolverProvider } from "@/cache/implementations/derivables/cache-resolver-provider/cache-resolver.provider.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: cacheResolverProvider",
    { tags: ["Memory", "Derivables", "Cache"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and initialize a resolver from tokenized adapters", async () => {
            const adapterToken = container.registerValue({
                label: "primaryAdapter",
                value: new NoOpCacheAdapter(),
            });
            const { cacheResolver } = container.registerProvider(
                cacheResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(cacheResolver);

            expect(resolver).toBeInstanceOf(CacheResolver);

            const cache = resolver.use();

            expect(cache).toBeDefined();

            await container.deInit();
        });
    },
);
