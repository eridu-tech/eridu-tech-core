import { beforeEach, describe, expect, test } from "vite-plus/test";

import {
    MemoryCacheAdapter,
    memoryCacheProvider,
} from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { sessionResolverProvider } from "@/session/impl/core/session-resolver-provider/session.resolver.provider.js";
import { SessionResolver } from "@/session/impl/core/session-resolver/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { SessionData } from "@/session/contracts/_module-exports.js";

describe(
    "function: sessionResolverProvider",
    { tags: ["Memory", "Core", "Impl", "Session"] },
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
                value: new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                }),
            });
            const { sessionResolver } = container.registerProvider(
                sessionResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(sessionResolver);
            expect(resolver).toBeInstanceOf(SessionResolver);

            const session = resolver.use();
            await session.put("session-id", { userId: "1" }, TimeSpan.fromMinutes(5));
            expect(await session.get("session-id")).toStrictEqual({ userId: "1" });

            await container.deInit();
        });

        test("Should accept a cache adapter token", async () => {
            const { memoryCache } =
                container.registerProvider(memoryCacheProvider<SessionData | string>());
            const { sessionResolver } = container.registerProvider(
                sessionResolverProvider({
                    adapters: {
                        primary: memoryCache,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const session = container.resolveOrFail(sessionResolver).use();
            await session.put("session-id", { userId: "1" }, TimeSpan.fromMinutes(5));
            expect(await session.get("session-id")).toStrictEqual({ userId: "1" });

            await container.deInit();
        });
    },
);
