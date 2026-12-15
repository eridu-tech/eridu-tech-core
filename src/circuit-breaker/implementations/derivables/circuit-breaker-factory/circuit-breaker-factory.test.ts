import { beforeEach, describe, expect, test, vi } from "vitest";

import {
    BREAKER_POLICIES,
    IsolatedCircuitBreakerError,
    OpenCircuitBreakerError,
    CIRCUIT_BREAKER_TRIGGER,
    CIRCUIT_BREAKER_STATE,
    UnableToGetStateCircuitBreakerError,
    UnableToIsolateCircuitBreakerError,
    UnableToResetCircuitBreakerError,
    UnableToUpdateStateCircuitBreakerError,
} from "@/circuit-breaker/contracts/_module-exports.js";
import { MemoryCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/memory-circuit-breaker-adapter/_module-exports.js";
import { NoOpCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/no-op-circuit-breaker-adapter/_module-exports.js";
import { CircuitBreakerFactory } from "@/circuit-breaker/implementations/derivables/circuit-breaker-factory/circuit-breaker-factory.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import { delay } from "@/utilities/_module-exports.js";

import type {
    CircuitBreakerStateTransition,
    ICircuitBreakerAdapter,
    CircuitBreakerState,
    ICircuitBreaker,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

describe(
    "class: CircuitBreakerFactory",
    { tags: ["Memory", "Derivables", "Implementations", "CircuitBreaker"] },
    () => {
        const adapter = new NoOpCircuitBreakerAdapter();
        const KEY = "A";

        let suiteSerde: SuperJsonSerde;
        let circuitBreakerFactory: CircuitBreakerFactory;
        const slowCallTime = TimeSpan.fromMilliseconds(50);
        beforeEach(() => {
            vi.resetAllMocks();
            vi.clearAllMocks();
            suiteSerde = new SuperJsonSerde();
            circuitBreakerFactory = new CircuitBreakerFactory({
                adapter,
                serde: suiteSerde,
                defaultSlowCallTime: slowCallTime,
                enableAsyncTracking: false,
            });
            circuitBreakerFactory.init();
        });

        class UnexpectedErrorA extends Error {}
        class UnexpectedErrorB extends Error {}

        describe("API tests:", () => {
            describe("method: runOrFail", () => {
                describe("CIRCUIT_BREAKER_TRIGGER.BOTH:", () => {
                    test("Should call ICircuitBreakerAdapter.trackFailure when the function throws an error", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.BOTH,
                            },
                        );
                        try {
                            await circuitBreaker.runOrFail(() => {
                                return Promise.reject(
                                    new UnexpectedErrorA("UNEXPECTED ERROR"),
                                );
                            });
                        } catch (error: unknown) {
                            if (!(error instanceof UnexpectedErrorA)) {
                                throw error;
                            }
                        }

                        expect(trackFailureSpy).toHaveBeenCalledOnce();
                    });
                    test("Should call ICircuitBreakerAdapter.trackFailure when the function exceedes the CircuitBreakerFactorySettings.slowCallTime", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.BOTH,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {
                            await delay(slowCallTime.addMilliseconds(10));
                        });

                        expect(trackFailureSpy).toHaveBeenCalledOnce();
                    });
                    test("Should call ICircuitBreakerAdapter.trackSuccess when the function does not throw an error and does not exceed the CircuitBreakerFactorySettings.slowCallTime", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackSuccessSpy = vi
                            .spyOn(adapter, "trackSuccess")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.BOTH,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {});

                        expect(trackSuccessSpy).toHaveBeenCalledOnce();
                    });
                    test("Should not call ICircuitBreakerAdapter.trackFailure when given error doesnt match the error policy", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );

                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.BOTH,
                                errorPolicy: UnexpectedErrorA,
                            },
                        );
                        try {
                            await circuitBreaker.runOrFail(() => {
                                return Promise.reject(new UnexpectedErrorB());
                            });
                        } catch (error: unknown) {
                            if (!(error instanceof UnexpectedErrorB)) {
                                throw error;
                            }
                        }

                        expect(trackFailureSpy).not.toHaveBeenCalled();
                    });
                    test("Should throw OpenCircuitBreakerError when in OpenedState", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.OPEN,
                                }),
                        );
                        vi.spyOn(adapter, "trackFailure").mockImplementation(
                            () => Promise.resolve(),
                        );

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.BOTH,
                            },
                        );
                        const promise = circuitBreaker.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            OpenCircuitBreakerError,
                        );
                    });
                    test("Should throw IsolatedCircuitBreakerError when in IsolatedState", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.ISOLATED,
                                }),
                        );
                        vi.spyOn(adapter, "trackFailure").mockImplementation(
                            () => Promise.resolve(),
                        );

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.BOTH,
                            },
                        );
                        const promise = circuitBreaker.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            IsolatedCircuitBreakerError,
                        );
                    });
                });
                describe("CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR:", () => {
                    test("Should call ICircuitBreakerAdapter.trackFailure when the function throws an error", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                            },
                        );
                        try {
                            await circuitBreaker.runOrFail(() => {
                                return Promise.reject(
                                    new UnexpectedErrorA("UNEXPECTED ERROR"),
                                );
                            });
                        } catch (error: unknown) {
                            if (!(error instanceof UnexpectedErrorA)) {
                                throw error;
                            }
                        }

                        expect(trackFailureSpy).toHaveBeenCalledOnce();
                    });
                    test("Should not call ICircuitBreakerAdapter.trackFailure when the function exceedes the CircuitBreakerFactorySettings.slowCallTime", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        vi.spyOn(adapter, "trackSuccess").mockImplementation(
                            () => Promise.resolve(),
                        );
                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {
                            await delay(slowCallTime.addMilliseconds(10));
                        });

                        expect(trackFailureSpy).not.toHaveBeenCalled();
                    });
                    test("Should call ICircuitBreakerAdapter.trackSuccess when the function exceedes the CircuitBreakerFactorySettings.slowCallTime", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        vi.spyOn(adapter, "trackSuccess").mockImplementation(
                            () => Promise.resolve(),
                        );
                        const trackSuccessSpy = vi
                            .spyOn(adapter, "trackSuccess")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {
                            await delay(slowCallTime.addMilliseconds(10));
                        });

                        expect(trackSuccessSpy).toHaveBeenCalled();
                    });
                    test("Should call ICircuitBreakerAdapter.trackSuccess when the function does not throw an error", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackSuccessSpy = vi
                            .spyOn(adapter, "trackSuccess")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {});

                        expect(trackSuccessSpy).toHaveBeenCalledOnce();
                    });
                    test("Should not call ICircuitBreakerAdapter.trackFailure when given error doesnt match the error policy", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );

                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                                errorPolicy: UnexpectedErrorA,
                            },
                        );
                        try {
                            await circuitBreaker.runOrFail(() => {
                                return Promise.reject(new UnexpectedErrorB());
                            });
                        } catch (error: unknown) {
                            if (!(error instanceof UnexpectedErrorB)) {
                                throw error;
                            }
                        }

                        expect(trackFailureSpy).not.toHaveBeenCalled();
                    });
                    test("Should throw OpenCircuitBreakerError when in OpenedState", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.OPEN,
                                }),
                        );
                        vi.spyOn(adapter, "trackFailure").mockImplementation(
                            () => Promise.resolve(),
                        );

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                            },
                        );
                        const promise = circuitBreaker.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            OpenCircuitBreakerError,
                        );
                    });
                    test("Should throw IsolatedCircuitBreakerError when in IsolatedState", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.ISOLATED,
                                }),
                        );
                        vi.spyOn(adapter, "trackFailure").mockImplementation(
                            () => Promise.resolve(),
                        );

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_ERROR,
                            },
                        );
                        const promise = circuitBreaker.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            IsolatedCircuitBreakerError,
                        );
                    });
                });
                describe("CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL:", () => {
                    test("Should not call ICircuitBreakerAdapter.trackFailure when the function throws an error", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
                            },
                        );
                        try {
                            await circuitBreaker.runOrFail(() => {
                                return Promise.reject(
                                    new UnexpectedErrorA("UNEXPECTED ERROR"),
                                );
                            });
                        } catch (error: unknown) {
                            if (!(error instanceof UnexpectedErrorA)) {
                                throw error;
                            }
                        }

                        expect(trackFailureSpy).not.toHaveBeenCalled();
                    });
                    test("Should call ICircuitBreakerAdapter.trackFailure when the function exceedes the CircuitBreakerFactorySettings.slowCallTime", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {
                            await delay(slowCallTime.addMilliseconds(10));
                        });

                        expect(trackFailureSpy).toHaveBeenCalledOnce();
                    });
                    test("Should call ICircuitBreakerAdapter.trackSuccess when does not exceed the CircuitBreakerFactorySettings.slowCallTime", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );
                        const trackSuccessSpy = vi
                            .spyOn(adapter, "trackSuccess")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
                            },
                        );
                        await circuitBreaker.runOrFail(async () => {});

                        expect(trackSuccessSpy).toHaveBeenCalledOnce();
                    });
                    test("Should not call ICircuitBreakerAdapter.trackFailure when given error doesnt match the error policy", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.CLOSED,
                                }),
                        );

                        const trackFailureSpy = vi
                            .spyOn(adapter, "trackFailure")
                            .mockImplementation(() => Promise.resolve());

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
                                errorPolicy: UnexpectedErrorA,
                            },
                        );
                        try {
                            await circuitBreaker.runOrFail(() => {
                                return Promise.reject(new UnexpectedErrorB());
                            });
                        } catch (error: unknown) {
                            if (!(error instanceof UnexpectedErrorB)) {
                                throw error;
                            }
                        }

                        expect(trackFailureSpy).not.toHaveBeenCalled();
                    });
                    test("Should throw OpenCircuitBreakerError when in OpenedState", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.OPEN,
                                }),
                        );
                        vi.spyOn(adapter, "trackFailure").mockImplementation(
                            () => Promise.resolve(),
                        );

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
                            },
                        );
                        const promise = circuitBreaker.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            OpenCircuitBreakerError,
                        );
                    });
                    test("Should throw IsolatedCircuitBreakerError when in IsolatedState", async () => {
                        vi.spyOn(adapter, "updateState").mockImplementation(
                            () =>
                                Promise.resolve({
                                    from: CIRCUIT_BREAKER_STATE.CLOSED,
                                    to: CIRCUIT_BREAKER_STATE.ISOLATED,
                                }),
                        );
                        vi.spyOn(adapter, "trackFailure").mockImplementation(
                            () => Promise.resolve(),
                        );

                        const circuitBreaker = circuitBreakerFactory.create(
                            KEY,
                            {
                                trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
                            },
                        );
                        const promise = circuitBreaker.runOrFail(() => {
                            return Promise.reject(
                                new UnexpectedErrorA("UNEXPECTED ERROR"),
                            );
                        });
                        await expect(promise).rejects.toThrow(
                            IsolatedCircuitBreakerError,
                        );
                    });
                });
            });
            describe("method: isolate", () => {
                test("Should call ICircuitBreakerAdapter.isolate", async () => {
                    const isolateSpy = vi
                        .spyOn(adapter, "isolate")
                        .mockImplementation(() => Promise.resolve());

                    const circuitBreaker = circuitBreakerFactory.create(KEY);

                    await circuitBreaker.isolate();

                    expect(isolateSpy).toHaveBeenCalledOnce();
                });
            });
            describe("method: reset", () => {
                test("Should call ICircuitBreakerAdapter.reset", async () => {
                    const resetSpy = vi
                        .spyOn(adapter, "reset")
                        .mockImplementation(() => Promise.resolve());

                    const circuitBreaker = circuitBreakerFactory.create(KEY);

                    await circuitBreaker.reset();

                    expect(resetSpy).toHaveBeenCalledOnce();
                });
            });
        });
        describe("Serde tests:", () => {
            test("Should differentiate between different adapters", async () => {
                class WrapperCircuitBreakerAdapter implements ICircuitBreakerAdapter {
                    readonly #adapter_: ICircuitBreakerAdapter;

                    constructor(adapter_: ICircuitBreakerAdapter) {
                        this.#adapter_ = adapter_;
                    }

                    getState(key: string): Promise<CircuitBreakerState> {
                        return this.#adapter_.getState(key);
                    }
                    updateState(
                        key: string,
                    ): Promise<CircuitBreakerStateTransition> {
                        return this.#adapter_.updateState(key);
                    }
                    isolate(key: string): Promise<void> {
                        return this.#adapter_.isolate(key);
                    }
                    trackFailure(key: string): Promise<void> {
                        return this.#adapter_.trackFailure(key);
                    }
                    trackSuccess(key: string): Promise<void> {
                        return this.#adapter_.trackSuccess(key);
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
                const circuitBreakerPolicy = {
                    type: BREAKER_POLICIES.CONSECUTIVE,
                    failureThreshold: 1,
                    successThreshold: 1,
                } as const;

                const circuitBreakerFactory1 = new CircuitBreakerFactory({
                    adapter: new WrapperCircuitBreakerAdapter(
                        new MemoryCircuitBreakerAdapter({
                            circuitBreakerPolicy,
                        }),
                    ),
                    enableAsyncTracking: false,
                    serde,
                });
                circuitBreakerFactory1.init();
                const circuitBreaker1 = circuitBreakerFactory1.create(key);

                try {
                    await circuitBreaker1.runOrFail(() => {
                        return Promise.reject(
                            new UnexpectedErrorA("Unexpected error"),
                        );
                    });
                } catch (error: unknown) {
                    if (!(error instanceof UnexpectedErrorA)) {
                        throw error;
                    }
                }

                const circuitBreakerFactory2 = new CircuitBreakerFactory({
                    adapter: new MemoryCircuitBreakerAdapter({
                        circuitBreakerPolicy,
                    }),
                    enableAsyncTracking: false,
                    serde,
                });
                circuitBreakerFactory2.init();
                const circuitBreaker2 = circuitBreakerFactory2.create(key);

                const deserializedCircuitBreaker2 =
                    serde.deserialize<ICircuitBreaker>(
                        serde.serialize(circuitBreaker2),
                    );
                const handler = vi.fn();
                await deserializedCircuitBreaker2.runOrFail(handler);
                expect(handler).toHaveBeenCalledOnce();
            });
            test("Should differentiate between different serializationIds", async () => {
                const serde = new SuperJsonSerde();
                const key = "a";
                const circuitBreakerPolicy = {
                    type: BREAKER_POLICIES.CONSECUTIVE,
                    failureThreshold: 1,
                    successThreshold: 1,
                } as const;

                const circuitBreakerFactory1 = new CircuitBreakerFactory({
                    adapter: new MemoryCircuitBreakerAdapter({
                        circuitBreakerPolicy,
                    }),
                    enableAsyncTracking: false,
                    serializationId: "adapter1",
                    serde,
                });
                circuitBreakerFactory1.init();
                const circuitBreaker1 = circuitBreakerFactory1.create(key);

                try {
                    await circuitBreaker1.runOrFail(() => {
                        return Promise.reject(
                            new UnexpectedErrorA("Unexpected error"),
                        );
                    });
                } catch (error: unknown) {
                    if (!(error instanceof UnexpectedErrorA)) {
                        throw error;
                    }
                }

                const circuitBreakerFactory2 = new CircuitBreakerFactory({
                    adapter: new MemoryCircuitBreakerAdapter({
                        circuitBreakerPolicy,
                    }),
                    enableAsyncTracking: false,
                    serializationId: "adapter2",
                    serde,
                });
                circuitBreakerFactory2.init();
                const circuitBreaker2 = circuitBreakerFactory2.create(key);

                const deserializedCircuitBreaker2 =
                    serde.deserialize<ICircuitBreaker>(
                        serde.serialize(circuitBreaker2),
                    );
                const handler = vi.fn();
                await deserializedCircuitBreaker2.runOrFail(handler);
                expect(handler).toHaveBeenCalledOnce();
            });

            function createPlugin(): PluginFn<ICircuitBreaker> {
                return ({ enhance, instance }) => {
                    enhance(instance, "runOrFail", async ({ next }) => {
                        return await next();
                    });
                };
            }

            test("Should preserve the key of a wrapped circuit breaker", async () => {
                const circuitBreaker = circuitBreakerFactory.create(KEY);
                const wrappedCircuitBreaker = withPlugin(
                    circuitBreaker,
                    createPlugin(),
                );

                const deserializedCircuitBreaker =
                    suiteSerde.deserialize<ICircuitBreaker>(
                        suiteSerde.serialize(wrappedCircuitBreaker),
                    );

                expect(deserializedCircuitBreaker.key).toBe(KEY);
                await expect(
                    deserializedCircuitBreaker.getState(),
                ).resolves.toBe(CIRCUIT_BREAKER_STATE.CLOSED);
            });
            test("Should serialize a wrapped circuit breaker with an enhanced method and keep it operational", async () => {
                const circuitBreaker = circuitBreakerFactory.create(KEY);
                const wrappedCircuitBreaker = withPlugin(
                    circuitBreaker,
                    createPlugin(),
                );

                const handler = vi.fn();
                await wrappedCircuitBreaker.runOrFail(handler);
                expect(handler).toHaveBeenCalledOnce();

                const deserializedCircuitBreaker =
                    suiteSerde.deserialize<ICircuitBreaker>(
                        suiteSerde.serialize(wrappedCircuitBreaker),
                    );
                const deserializedHandler = vi.fn();
                await deserializedCircuitBreaker.runOrFail(deserializedHandler);
                expect(deserializedHandler).toHaveBeenCalledOnce();
            });
            test("Should preserve a wrapped circuit breaker when a custom serializationId is set", () => {
                const customCircuitBreakerFactory = new CircuitBreakerFactory({
                    adapter: new NoOpCircuitBreakerAdapter(),
                    enableAsyncTracking: false,
                    serde: suiteSerde,
                    serializationId: "custom",
                });
                customCircuitBreakerFactory.init();

                const circuitBreaker = customCircuitBreakerFactory.create(KEY);
                const wrappedCircuitBreaker = withPlugin(
                    circuitBreaker,
                    createPlugin(),
                );

                const deserializedCircuitBreaker =
                    suiteSerde.deserialize<ICircuitBreaker>(
                        suiteSerde.serialize(wrappedCircuitBreaker),
                    );

                expect(deserializedCircuitBreaker.key).toBe(KEY);
            });
        });
        describe("Unexpected adapter error handling:", () => {
            let unexpectedError: Error;
            let failingCircuitBreakerFactory: CircuitBreakerFactory;

            beforeEach(() => {
                unexpectedError = new Error("Unexpected adapter error");
                failingCircuitBreakerFactory = new CircuitBreakerFactory({
                    adapter: {
                        getState: vi.fn().mockRejectedValue(unexpectedError),
                        updateState: vi.fn().mockRejectedValue(unexpectedError),
                        isolate: vi.fn().mockRejectedValue(unexpectedError),
                        trackFailure: vi
                            .fn()
                            .mockRejectedValue(unexpectedError),
                        trackSuccess: vi
                            .fn()
                            .mockRejectedValue(unexpectedError),
                        reset: vi.fn().mockRejectedValue(unexpectedError),
                        removeByPrefix: vi
                            .fn()
                            .mockRejectedValue(unexpectedError),
                    },
                });
                failingCircuitBreakerFactory.init();
            });

            test("Should reject with UnableToGetStateCircuitBreakerError when adapter getState fails", async () => {
                const promise = failingCircuitBreakerFactory
                    .create("a")
                    .getState();

                await expect(promise).rejects.toThrow(
                    UnableToGetStateCircuitBreakerError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToUpdateStateCircuitBreakerError when adapter updateState fails", async () => {
                const promise = failingCircuitBreakerFactory
                    .create("a")
                    .runOrFail(() => Promise.resolve());

                await expect(promise).rejects.toThrow(
                    UnableToUpdateStateCircuitBreakerError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToIsolateCircuitBreakerError when adapter isolate fails", async () => {
                const promise = failingCircuitBreakerFactory
                    .create("a")
                    .isolate();

                await expect(promise).rejects.toThrow(
                    UnableToIsolateCircuitBreakerError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToResetCircuitBreakerError when adapter reset fails", async () => {
                const promise = failingCircuitBreakerFactory
                    .create("a")
                    .reset();

                await expect(promise).rejects.toThrow(
                    UnableToResetCircuitBreakerError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });
    },
);
