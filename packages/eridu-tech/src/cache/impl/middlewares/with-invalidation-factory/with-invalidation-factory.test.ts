import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { cacheToken } from "@/cache/contracts/_module-exports.js";
import { NoOpCacheAdapter } from "@/cache/impl/adapters/no-op-cache-adapter/_module-exports.js";
import { Cache } from "@/cache/impl/core/_module-exports.js";
import { withInvalidationFactory } from "@/cache/impl/middlewares/with-invalidation-factory/with-invalidation-factory.js";
import { use } from "@/middleware/impl/core/_module-exports.js";

describe(
    "function: withInvalidationFactory",
    { tags: ["Memory", "Middlewares", "Impl", "Cache"] },
    () => {
        const cache = new Cache({
            adapter: new NoOpCacheAdapter(),
        });
        const cacheResolver = {
            use: vi.fn<(_adapter?: "memory" | "secondary") => Cache>(
                (_adapter?: "memory" | "secondary") => cache,
            ),
        };

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });
        test("Should remove the key derived from the arguments before invoking the wrapped function", async () => {
            const spy = vi.spyOn(cache, "removeMany");
            const withInvalidation = withInvalidationFactory(cacheResolver);
            const innerFn = vi.fn<(id: string) => Promise<string>>(
                (id: string): Promise<string> => {
                    return Promise.resolve(`value-${id}`);
                },
            );

            const wrapped = use(
                innerFn,
                withInvalidation({
                    key: ([id]) => `cache:${id}`,
                }),
            );

            const result = await wrapped("42");

            expect(result).toBe("value-42");
            expect(spy).toHaveBeenCalledExactlyOnceWith(cacheToken("cache:42"));
            expect(innerFn).toHaveBeenCalledExactlyOnceWith("42");
        });
        test("Should remove the key after calling the wrapped function", async () => {
            const spy = vi.spyOn(cache, "removeMany");
            const withInvalidation = withInvalidationFactory(cacheResolver);
            const innerFn = vi.fn<(_id: string) => Promise<void>>((_id: string): Promise<void> =>
                Promise.resolve(),
            );

            const wrapped = use(
                innerFn,
                withInvalidation({
                    key: ([id]) => `cache:${id}`,
                }),
            );

            await wrapped("a");

            expect(spy).toHaveBeenCalledExactlyOnceWith(cacheToken("cache:a"));
            expect(innerFn).toHaveBeenCalledExactlyOnceWith("a");
            const removeOrder = spy.mock.invocationCallOrder[0] as number;
            const innerOrder = innerFn.mock.invocationCallOrder[0] as number;
            expect(innerOrder).toBeLessThan(removeOrder);
        });
        test("Should derive the key from multiple wrapped function arguments", async () => {
            const spy = vi.spyOn(cache, "removeMany");
            const withInvalidation = withInvalidationFactory(cacheResolver);
            const innerFn = vi.fn<(_userId: string, _postId: string) => Promise<void>>(
                (_userId: string, _postId: string): Promise<void> => Promise.resolve(),
            );

            const wrapped = use(
                innerFn,
                withInvalidation({
                    key: ([userId, postId]) => `user:${userId}:post:${postId}`,
                }),
            );

            await wrapped("u1", "p2");

            expect(spy).toHaveBeenCalledExactlyOnceWith(cacheToken("user:u1:post:p2"));
            expect(innerFn).toHaveBeenCalledExactlyOnceWith("u1", "p2");
        });
        test("Should pass through the wrapped function's arguments and return value", async () => {
            const spy = vi.spyOn(cache, "removeMany");
            const withInvalidation = withInvalidationFactory(cacheResolver);
            const innerFn = vi.fn<(a: string, b: string) => Promise<string>>(
                (a: string, b: string): Promise<string> => Promise.resolve(`${a}-${b}`),
            );

            const wrapped = use(
                innerFn,
                withInvalidation({
                    key: ([a, b]) => `${a}:${b}`,
                }),
            );

            const result = await wrapped("2", "3");

            expect(result).toBe("2-3");
            expect(spy).toHaveBeenCalledExactlyOnceWith(cacheToken("2:3"));
            expect(innerFn).toHaveBeenCalledExactlyOnceWith("2", "3");
        });

        test("Should invalidate using the selected cache adapter", async () => {
            const spy = vi.spyOn(cache, "removeMany");
            const withInvalidation = withInvalidationFactory(cacheResolver);
            const innerFn = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());

            await use(
                innerFn,
                withInvalidation.use("secondary")({
                    key: () => "cache:key",
                }),
            )();

            expect(cacheResolver.use).toHaveBeenCalledExactlyOnceWith("secondary");
            expect(spy).toHaveBeenCalledExactlyOnceWith(cacheToken("cache:key"));
        });
    },
);
