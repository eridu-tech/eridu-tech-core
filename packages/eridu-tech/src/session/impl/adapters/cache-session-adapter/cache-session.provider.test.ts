import { beforeEach, describe, expect, test } from "vite-plus/test";

import { memoryCacheProvider } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    CacheSessionAdapter,
    cacheSessionProvider,
} from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { SessionData } from "@/session/contracts/_module-exports.js";

describe(
    "function: cacheSessionProvider",
    { tags: ["Memory", "Adapters", "Impl", "Session"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a cache session adapter", async () => {
            const { memoryCache } =
                container.registerProvider(memoryCacheProvider<SessionData | string>());
            const { cacheSession } = container.registerProvider(
                cacheSessionProvider({
                    adapter: memoryCache,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(cacheSession);
            await adapter.put("session-id", { userId: "1" }, TimeSpan.fromMinutes(5));

            expect(adapter).toBeInstanceOf(CacheSessionAdapter);
            expect(await adapter.get("session-id")).toStrictEqual({ userId: "1" });

            await container.deInit();
        });
    },
);
