import { beforeEach, describe, expect, test, vi } from "vitest";

import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import {
    BlockedRateLimiterError,
    RATE_LIMITER_STATE,
    UnableToGetStateRateLimiterError,
    UnableToResetRateLimiterError,
    UnableToUpdateStateRateLimiterError,
} from "@/rate-limiter/contracts/_module-exports.js";
import { MemoryRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/memory-rate-limiter-adapter.js";
import { NoOpRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/no-op-rate-limiter-adapter/_module-exports.js";
import { RateLimiterFactory } from "@/rate-limiter/implementations/derivables/rate-limiter-factory/rate-limiter-factory.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { PluginFn } from "@/middleware/contracts/_module-exports.js";
import type {
    RateLimiterExpiredState,
    IRateLimiterAdapter,
    IRateLimiterAdapterState,
    RateLimiterAllowedState,
    RateLimiterBlockedState,
    IRateLimiter,
} from "@/rate-limiter/contracts/_module-exports.js";

describe(
    "class: RateLimiterFactory",
    { tags: ["Memory", "Derivables", "Implementations", "RateLimiter"] },
    () => {
        const adapter = new NoOpRateLimiterAdapter();
        const KEY = "a";

        class UnexpectedErrorA extends Error {}

        let suiteSerde: SuperJsonSerde;
        let rateLimiterFactory: RateLimiterFactory;
        beforeEach(() => {
            vi.resetAllMocks();
            vi.clearAllMocks();
            suiteSerde = new SuperJsonSerde();
            rateLimiterFactory = new RateLimiterFactory({
                adapter,
                serde: suiteSerde,
            });
            rateLimiterFactory.init();
        });

        describe("API tests:", () => {
            describe("method: runOrFail", () => {
                describe("onlyError = true", () => {
                    test("Should call IRateLimiterAdapter.updateState when the function throws an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        const updateStateSpy = vi
                            .spyOn(adapter, "updateState")
                            .mockImplementation(() => Promise.resolve(state));
                        vi.spyOn(adapter, "getState").mockImplementation(() =>
                            Promise.resolve(state),
                        );

                        await expect(
                            rateLimiterFactory
                                .create(KEY, {
                                    limit: 5,
                                    onlyError: true,
                                })
                                .runOrFail(() => {
                                    throw new Error("Unexpected error");
                                }),
                        ).rejects.toThrow("Unexpected error");

                        expect(updateStateSpy).toHaveBeenCalledOnce();
                    });
                    test("Should not call IRateLimiterAdapter.updateState when the function does not throw an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        const updateStateSpy = vi
                            .spyOn(adapter, "updateState")
                            .mockImplementation(() => Promise.resolve(state));
                        vi.spyOn(adapter, "getState").mockImplementation(() =>
                            Promise.resolve(state),
                        );

                        await rateLimiterFactory
                            .create(KEY, {
                                limit: 5,
                                onlyError: true,
                            })
                            .runOrFail(() => {});

                        expect(updateStateSpy).not.toHaveBeenCalled();
                    });
                    test("Should call IRateLimiterAdapter.getState when the function throws an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () => Promise.resolve(state),
                        );
                        const getStateSpy = vi
                            .spyOn(adapter, "getState")
                            .mockImplementation(() => Promise.resolve(state));

                        await expect(
                            rateLimiterFactory
                                .create(KEY, {
                                    limit: 5,
                                    onlyError: true,
                                })
                                .runOrFail(() => {
                                    throw new Error("Unexpected error");
                                }),
                        ).rejects.toThrow("Unexpected error");

                        expect(getStateSpy).toHaveBeenCalledOnce();
                    });
                    test("Should call IRateLimiterAdapter.getState when the function does not throw an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () => Promise.resolve(state),
                        );
                        const getStateSpy = vi
                            .spyOn(adapter, "getState")
                            .mockImplementation(() => Promise.resolve(state));

                        await rateLimiterFactory
                            .create(KEY, {
                                limit: 5,
                                onlyError: true,
                            })
                            .runOrFail(() => {});

                        expect(getStateSpy).toHaveBeenCalledOnce();
                    });
                    test("Should throw BlockedRateLimiterError when in limit is reached", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: false,
                            attempt: 1,
                            resetTime: TimeSpan.fromMinutes(5).toEndDate(),
                        };
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () => Promise.resolve(state),
                        );
                        vi.spyOn(adapter, "getState").mockImplementation(() =>
                            Promise.resolve(state),
                        );

                        const rateLimiter = rateLimiterFactory.create(KEY, {
                            limit: 5,
                            onlyError: true,
                        });
                        const promise = rateLimiter.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            BlockedRateLimiterError,
                        );
                    });
                });
                describe("onlyError = false", () => {
                    test("Should call IRateLimiterAdapter.updateState when the function throws an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        const updateStateSpy = vi
                            .spyOn(adapter, "updateState")
                            .mockImplementation(() => Promise.resolve(state));
                        vi.spyOn(adapter, "getState").mockImplementation(() =>
                            Promise.resolve(state),
                        );

                        await expect(
                            rateLimiterFactory
                                .create(KEY, {
                                    limit: 5,
                                    onlyError: false,
                                })
                                .runOrFail(() => {
                                    throw new Error("Unexpected error");
                                }),
                        ).rejects.toThrow("Unexpected error");

                        expect(updateStateSpy).toHaveBeenCalledOnce();
                    });
                    test("Should call IRateLimiterAdapter.updateState when the function does not throw an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        const updateStateSpy = vi
                            .spyOn(adapter, "updateState")
                            .mockImplementation(() => Promise.resolve(state));
                        vi.spyOn(adapter, "getState").mockImplementation(() =>
                            Promise.resolve(state),
                        );

                        await rateLimiterFactory
                            .create(KEY, {
                                limit: 5,
                                onlyError: false,
                            })
                            .runOrFail(() => {});

                        expect(updateStateSpy).toHaveBeenCalledOnce();
                    });
                    test("Should not call IRateLimiterAdapter.getState when the function throws an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () => Promise.resolve(state),
                        );
                        const getStateSpy = vi
                            .spyOn(adapter, "getState")
                            .mockImplementation(() => Promise.resolve(state));

                        await expect(
                            rateLimiterFactory
                                .create(KEY, {
                                    limit: 5,
                                    onlyError: false,
                                })
                                .runOrFail(() => {
                                    throw new Error("Unexpected error");
                                }),
                        ).rejects.toThrow("Unexpected error");

                        expect(getStateSpy).not.toHaveBeenCalled();
                    });
                    test("Should not call IRateLimiterAdapter.getState when the function does not throw an error", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: true,
                            attempt: 1,
                            resetTime: TimeSpan.fromMilliseconds(1).toEndDate(),
                        };
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () => Promise.resolve(state),
                        );
                        const getStateSpy = vi
                            .spyOn(adapter, "getState")
                            .mockImplementation(() => Promise.resolve(state));

                        await rateLimiterFactory
                            .create(KEY, {
                                limit: 5,
                                onlyError: false,
                            })
                            .runOrFail(() => {});

                        expect(getStateSpy).not.toHaveBeenCalled();
                    });
                    test("Should throw BlockedRateLimiterError when in limit is reached", async () => {
                        const state: IRateLimiterAdapterState = {
                            success: false,
                            attempt: 1,
                            resetTime: TimeSpan.fromMinutes(5).toEndDate(),
                        };
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () => Promise.resolve(state),
                        );

                        const rateLimiter = rateLimiterFactory.create(KEY, {
                            limit: 5,
                            onlyError: false,
                        });
                        const promise = rateLimiter.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            BlockedRateLimiterError,
                        );
                    });
                });
            });
            describe("method: reset", () => {
                test("Should call IRateLimiterAdapter.reset", async () => {
                    const resetSpy = vi
                        .spyOn(adapter, "reset")
                        .mockImplementation(() => Promise.resolve());

                    const rateLimiter = rateLimiterFactory.create(KEY, {
                        limit: 10,
                    });

                    await rateLimiter.reset();

                    expect(resetSpy).toHaveBeenCalledOnce();
                });
            });
            describe("method: getState", () => {
                test("Should call IRateLimiterAdapter.getState", async () => {
                    const getStateSpy = vi
                        .spyOn(adapter, "getState")
                        .mockImplementation(() => Promise.resolve(null));

                    const rateLimiter = rateLimiterFactory.create(KEY, {
                        limit: 10,
                    });

                    await rateLimiter.getState();

                    expect(getStateSpy).toHaveBeenCalledOnce();
                });
                test("Should return RateLimiterExpiredState when IRateLimiterAdapter.getState returns null", async () => {
                    vi.spyOn(adapter, "getState").mockImplementation(() =>
                        Promise.resolve(null),
                    );

                    const rateLimiter = rateLimiterFactory.create(KEY, {
                        limit: 10,
                    });

                    const state = await rateLimiter.getState();

                    expect(state).toEqual({
                        type: RATE_LIMITER_STATE.EXPIRED,
                    } satisfies RateLimiterExpiredState);
                });
                test("Should return RateLimiterAllowedState when IRateLimiterAdapter.getState returns success state", async () => {
                    const limit = 5;
                    const resetTime = TimeSpan.fromMilliseconds(1);
                    const attempt = 1;
                    vi.spyOn(adapter, "getState").mockImplementation(() =>
                        Promise.resolve({
                            success: true,
                            attempt,
                            resetTime: resetTime.toEndDate(),
                        } satisfies IRateLimiterAdapterState),
                    );

                    const rateLimiter = rateLimiterFactory.create(KEY, {
                        limit,
                    });

                    const state = await rateLimiter.getState();

                    expect(state).toEqual({
                        type: RATE_LIMITER_STATE.ALLOWED,
                        usedAttempts: attempt,
                        remainingAttempts: limit - attempt,
                        limit,
                        resetAfter: resetTime,
                    } satisfies RateLimiterAllowedState);
                });
                test("Should return RateLimiterBlockedState when IRateLimiterAdapter.getState returns failure state", async () => {
                    const limit = 5;
                    const resetTime = TimeSpan.fromMilliseconds(1);
                    const attempt = 6;
                    vi.spyOn(adapter, "getState").mockImplementation(() =>
                        Promise.resolve({
                            success: false,
                            attempt,
                            resetTime: resetTime.toEndDate(),
                        } satisfies IRateLimiterAdapterState),
                    );

                    const rateLimiter = rateLimiterFactory.create(KEY, {
                        limit,
                    });

                    const state = await rateLimiter.getState();

                    expect(state).toEqual({
                        type: RATE_LIMITER_STATE.BLOCKED,
                        limit,
                        retryAfter: resetTime,
                        totalAttempts: attempt,
                        exceedAttempts: attempt - limit,
                    } satisfies RateLimiterBlockedState);
                });
            });
        });
        describe("Serde tests:", () => {
            test("Should differentiate between different adapters", async () => {
                class WrapperRateLimiterAdapter implements IRateLimiterAdapter {
                    readonly #adapter_: IRateLimiterAdapter;

                    constructor(adapter_: IRateLimiterAdapter) {
                        this.#adapter_ = adapter_;
                    }

                    getState(
                        key: string,
                    ): Promise<IRateLimiterAdapterState | null> {
                        return this.#adapter_.getState(key);
                    }

                    updateState(
                        key: string,
                        limit: number,
                    ): Promise<IRateLimiterAdapterState> {
                        return this.#adapter_.updateState(key, limit);
                    }

                    reset(key: string): Promise<void> {
                        return this.#adapter_.reset(key);
                    }

                    removeByPrefix(prefix: string): Promise<void> {
                        return this.#adapter_.removeByPrefix(prefix);
                    }
                }

                const serde = new SuperJsonSerde();
                const key = "a";

                const rateLimiterFactory1 = new RateLimiterFactory({
                    adapter: new WrapperRateLimiterAdapter(
                        new MemoryRateLimiterAdapter(),
                    ),
                    serde,
                });
                rateLimiterFactory1.init();
                const rateLimiter1 = rateLimiterFactory1.create(key, {
                    limit: 1,
                });

                try {
                    await rateLimiter1.runOrFail(() => {
                        return Promise.reject(
                            new UnexpectedErrorA("Unexpected error"),
                        );
                    });
                } catch (error: unknown) {
                    if (!(error instanceof UnexpectedErrorA)) {
                        throw error;
                    }
                }

                const rateLimiterFactory2 = new RateLimiterFactory({
                    adapter: new MemoryRateLimiterAdapter(),
                    serde,
                });
                rateLimiterFactory2.init();
                const rateLimiter2 = rateLimiterFactory2.create(key, {
                    limit: 1,
                });

                const deserializedRateLimiter2 =
                    serde.deserialize<IRateLimiter>(
                        serde.serialize(rateLimiter2),
                    );
                const handler = vi.fn();
                await deserializedRateLimiter2.runOrFail(handler);
                expect(handler).toHaveBeenCalledOnce();
            });
            test("Should differentiate between different serializationIds", async () => {
                const serde = new SuperJsonSerde();
                const key = "a";

                const rateLimiterFactory1 = new RateLimiterFactory({
                    adapter: new MemoryRateLimiterAdapter(),
                    serializationId: "adapter1",
                    serde,
                });
                rateLimiterFactory1.init();
                const rateLimiter1 = rateLimiterFactory1.create(key, {
                    limit: 1,
                });

                try {
                    await rateLimiter1.runOrFail(() => {
                        return Promise.reject(
                            new UnexpectedErrorA("Unexpected error"),
                        );
                    });
                } catch (error: unknown) {
                    if (!(error instanceof UnexpectedErrorA)) {
                        throw error;
                    }
                }

                const rateLimiterFactory2 = new RateLimiterFactory({
                    adapter: new MemoryRateLimiterAdapter(),
                    serializationId: "adapter2",
                    serde,
                });
                rateLimiterFactory2.init();
                const rateLimiter2 = rateLimiterFactory2.create(key, {
                    limit: 1,
                });

                const deserializedRateLimiter2 =
                    serde.deserialize<IRateLimiter>(
                        serde.serialize(rateLimiter2),
                    );
                const handler = vi.fn();
                await deserializedRateLimiter2.runOrFail(handler);
                expect(handler).toHaveBeenCalledOnce();
            });
            const LIMIT = 5;

            function createPlugin(): PluginFn<IRateLimiter> {
                return ({ enhance, instance }) => {
                    enhance(instance, "runOrFail", async ({ next }) => {
                        return await next();
                    });
                };
            }

            test("Should preserve the key and limit of a wrapped rate limiter", async () => {
                const rateLimiter = rateLimiterFactory.create(KEY, {
                    limit: LIMIT,
                });
                const wrappedRateLimiter = withPlugin(
                    rateLimiter,
                    createPlugin(),
                );

                const deserializedRateLimiter =
                    suiteSerde.deserialize<IRateLimiter>(
                        suiteSerde.serialize(wrappedRateLimiter),
                    );

                expect(deserializedRateLimiter.key).toBe(KEY);
                expect(deserializedRateLimiter.limit).toBe(LIMIT);
                await expect(
                    deserializedRateLimiter.getState(),
                ).resolves.toMatchObject({
                    type: RATE_LIMITER_STATE.ALLOWED,
                });
            });
            test("Should serialize a wrapped rate limiter with an enhanced method and keep it operational", async () => {
                const rateLimiter = rateLimiterFactory.create(KEY, {
                    limit: LIMIT,
                });
                const wrappedRateLimiter = withPlugin(
                    rateLimiter,
                    createPlugin(),
                );

                const handler = vi.fn();
                await wrappedRateLimiter.runOrFail(handler);
                expect(handler).toHaveBeenCalledOnce();

                const deserializedRateLimiter =
                    suiteSerde.deserialize<IRateLimiter>(
                        suiteSerde.serialize(wrappedRateLimiter),
                    );
                const deserializedHandler = vi.fn();
                await deserializedRateLimiter.runOrFail(deserializedHandler);
                expect(deserializedHandler).toHaveBeenCalledOnce();
            });
            test("Should preserve a wrapped rate limiter when a custom serializationId is set", () => {
                const customRateLimiterFactory = new RateLimiterFactory({
                    adapter,
                    serde: suiteSerde,
                    serializationId: "custom",
                });
                customRateLimiterFactory.init();

                const rateLimiter = customRateLimiterFactory.create(KEY, {
                    limit: LIMIT,
                });
                const wrappedRateLimiter = withPlugin(
                    rateLimiter,
                    createPlugin(),
                );

                const deserializedRateLimiter =
                    suiteSerde.deserialize<IRateLimiter>(
                        suiteSerde.serialize(wrappedRateLimiter),
                    );

                expect(deserializedRateLimiter.key).toBe(KEY);
                expect(deserializedRateLimiter.limit).toBe(LIMIT);
            });
        });
        describe("Unexpected adapter error handling:", () => {
            let unexpectedError: Error;
            let failingRateLimiterFactory: RateLimiterFactory;

            beforeEach(() => {
                unexpectedError = new Error("Unexpected adapter error");
                failingRateLimiterFactory = new RateLimiterFactory({
                    adapter: {
                        getState: vi.fn().mockRejectedValue(unexpectedError),
                        updateState: vi.fn().mockRejectedValue(unexpectedError),
                        reset: vi.fn().mockRejectedValue(unexpectedError),
                        removeByPrefix: vi
                            .fn()
                            .mockRejectedValue(unexpectedError),
                    },
                });
                failingRateLimiterFactory.init();
            });

            test("Should reject with UnableToGetStateRateLimiterError when adapter getState fails", async () => {
                const promise = failingRateLimiterFactory
                    .create("a", { limit: 1 })
                    .getState();

                await expect(promise).rejects.toThrow(
                    UnableToGetStateRateLimiterError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToUpdateStateRateLimiterError when adapter updateState fails", async () => {
                const promise = failingRateLimiterFactory
                    .create("a", { limit: 1 })
                    .runOrFail(() => Promise.resolve());

                await expect(promise).rejects.toThrow(
                    UnableToUpdateStateRateLimiterError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToResetRateLimiterError when adapter reset fails", async () => {
                const promise = failingRateLimiterFactory
                    .create("a", { limit: 1 })
                    .reset();

                await expect(promise).rejects.toThrow(
                    UnableToResetRateLimiterError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });
    },
);
