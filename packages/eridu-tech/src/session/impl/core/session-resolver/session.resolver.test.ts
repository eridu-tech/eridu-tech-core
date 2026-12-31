import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { Session, SessionResolver } from "@/session/impl/core/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

describe("class: SessionResolver", { tags: ["Memory", "Core", "Impl", "Session"] }, () => {
    type Adapters = "adapter1" | "adapter2" | "adapter3";
    const TTL = TimeSpan.fromMinutes(5);

    let adapter1: CacheSessionAdapter;
    let adapter2: CacheSessionAdapter;
    let resolver: SessionResolver<Adapters>;

    beforeEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();

        adapter1 = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });
        adapter2 = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });
        resolver = new SessionResolver<Adapters>({
            adapters: {
                adapter1,
                adapter2,
            },
            defaultAdapter: "adapter1",
        });
        resolver.init();
    });

    describe("Method: use", () => {
        test("Should throw DefaultAdapterNotDefinedError when called without arguments and no default adapter is configured", () => {
            const resolverWithoutDefaultAdapter = new SessionResolver<Adapters>({
                adapters: {
                    adapter1,
                    adapter2,
                },
            });

            expect(() => {
                resolverWithoutDefaultAdapter.use();
            }).toThrow(DefaultAdapterNotDefinedError);
        });

        test("Should throw UnregisteredAdapterError when called with an adapter name that is not registered", () => {
            expect(() => {
                resolver.use("adapter3");
            }).toThrow(UnregisteredAdapterError);
        });

        test("Should return the session of the registered adapter when called with its name", () => {
            expect(resolver.use("adapter1")).toBeInstanceOf(Session);
            expect(resolver.use("adapter2")).not.toBe(resolver.use("adapter1"));
        });

        test("Should call the explicitly selected adapter", async () => {
            const adapter1Spy = vi.spyOn(adapter1, "get");
            const adapter2Spy = vi.spyOn(adapter2, "get");

            await resolver.use("adapter2").get("session-id");

            expect(adapter2Spy).toHaveBeenCalledExactlyOnceWith("session-id");
            expect(adapter1Spy).not.toHaveBeenCalled();
        });
    });

    describe("Direct session methods", () => {
        test("Should delegate to the default adapter", async () => {
            const putSpy = vi.spyOn(adapter1, "put");
            const getSpy = vi.spyOn(adapter1, "get");
            const removeSpy = vi.spyOn(adapter1, "remove");

            await resolver.put("session-id", { userId: "1" }, TTL);
            await expect(resolver.getOr("session-id", {})).resolves.toEqual({ userId: "1" });
            await expect(resolver.exists("session-id")).resolves.toBe(true);
            await resolver.remove("session-id");

            expect(putSpy).toHaveBeenCalledOnce();
            expect(getSpy).toHaveBeenCalled();
            expect(removeSpy).toHaveBeenCalledExactlyOnceWith("session-id");
        });
    });
});
