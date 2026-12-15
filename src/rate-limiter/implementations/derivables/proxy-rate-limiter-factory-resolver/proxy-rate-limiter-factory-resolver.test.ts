import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/no-op-rate-limiter-adapter/no-op-rate-limiter-adapter.js";
import { ProxyRateLimiterFactoryResolver } from "@/rate-limiter/implementations/derivables/proxy-rate-limiter-factory-resolver/proxy-rate-limiter-factory-resolver.js";
import { RateLimiterFactoryResolver } from "@/rate-limiter/implementations/derivables/rate-limiter-factory-resolver/rate-limiter-factory-resolver.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";

import type { Mock } from "vitest";

import type {
    IRateLimiter,
    IRateLimiterAdapter,
    IRateLimiterFactory,
    IRateLimiterFactoryResolver,
} from "@/rate-limiter/contracts/_module-exports.js";
import type { IFlexibleSerde } from "@/serde/contracts/_module-exports.js";

describe(
    "class: ProxyRateLimiterFactoryResolver",
    { tags: ["Derivables", "Implementations", "RateLimiter"] },
    () => {
        type Adapters = "adapter1" | "adapter2";
        let rateLimiterFactory: IRateLimiterFactoryResolver<Adapters> &
            IRateLimiterFactory;
        let container: Container;
        let getState1: Mock<IRateLimiterAdapter["getState"]>;
        let getState2: Mock<IRateLimiterAdapter["getState"]>;
        let serde: IFlexibleSerde<string>;

        beforeEach(async () => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            serde = new SuperJsonSerde();

            container = new Container({
                adapter: new EagerContainerAdapter(),
            });

            const adapter1 = new NoOpRateLimiterAdapter();
            getState1 = vi.spyOn(adapter1, "getState");

            const adapter2 = new NoOpRateLimiterAdapter();
            getState2 = vi.spyOn(adapter2, "getState");

            const token = container.registerFactory({
                label: "rateLimiterFactoryResolver",
                factory: () => {
                    return new RateLimiterFactoryResolver<Adapters>({
                        adapters: {
                            adapter1,
                            adapter2,
                        },
                        defaultAdapter: "adapter1",
                        serde,
                    });
                },
                onAfterInit: (service) => {
                    service.init();
                },
                deps: {},
            });
            rateLimiterFactory = new ProxyRateLimiterFactoryResolver<Adapters>({
                get: () => {
                    return container.resolveOrFail(token);
                },
            });

            await container.init();
        });

        test("Default adapter:", async () => {
            const key = "a";
            await rateLimiterFactory.create(key, { limit: 2 }).getState();

            const args: Parameters<IRateLimiterAdapter["getState"]> = [key];

            expect(getState1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(getState2).not.toHaveBeenCalled();
        });
        test("Adapter 1:", async () => {
            const key = "a";
            await rateLimiterFactory
                .use("adapter1")
                .create(key, { limit: 2 })
                .getState();

            const args: Parameters<IRateLimiterAdapter["getState"]> = [key];

            expect(getState1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(getState2).not.toHaveBeenCalled();
        });
        test("Adapter 2:", async () => {
            const key = "a";
            await rateLimiterFactory
                .use("adapter2")
                .create(key, { limit: 2 })
                .getState();

            const args: Parameters<IRateLimiterAdapter["getState"]> = [key];

            expect(getState2).toHaveBeenCalledExactlyOnceWith(...args);
            expect(getState1).not.toHaveBeenCalled();
        });

        describe("Serde tests:", () => {
            test("Should serialize and deserialize a rate limiter created with the default adapter", async () => {
                const key = "a";
                const rateLimiter = rateLimiterFactory.create(key, {
                    limit: 2,
                });

                const deserializedRateLimiter = serde.deserialize<IRateLimiter>(
                    serde.serialize(rateLimiter),
                );

                await deserializedRateLimiter.getState();

                const args: Parameters<IRateLimiterAdapter["getState"]> = [key];

                expect(getState1).toHaveBeenCalledExactlyOnceWith(...args);
                expect(getState2).not.toHaveBeenCalled();
            });
            test("Should serialize and deserialize a rate limiter created with a specific adapter", async () => {
                const key = "a";
                const rateLimiter = rateLimiterFactory
                    .use("adapter2")
                    .create(key, { limit: 2 });

                const deserializedRateLimiter = serde.deserialize<IRateLimiter>(
                    serde.serialize(rateLimiter),
                );

                await deserializedRateLimiter.getState();

                const args: Parameters<IRateLimiterAdapter["getState"]> = [key];

                expect(getState2).toHaveBeenCalledExactlyOnceWith(...args);
                expect(getState1).not.toHaveBeenCalled();
            });
        });
    },
);
