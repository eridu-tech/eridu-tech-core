import { vi } from "vite-plus/test";
import { z } from "zod";

import { eventToken } from "@/event-bus/contracts/event-bus.contract.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay, ValidationError } from "@/utilities/impl/core/_module-exports.js";

import type { IEventBus } from "@/event-bus/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link eventBusTestSuite} to register the shared tests for
 * an {@link IEventBus} implementation.
 */
export type EventBusTestSuiteSettings = {
    /**
     * Assertion function used by the generated tests.
     */
    expect: ExpectStatic;
    /**
     * Test registration function used to declare individual test cases.
     */
    test: TestAPI;
    /**
     * Suite registration function used to group related test cases.
     */
    describe: SuiteAPI;
    /**
     * Hook registration function used to prepare each test.
     */
    beforeEach: typeof beforeEach;
    /**
     * Creates the event bus under test.
     * Called once before every test, so each test starts with a fresh event bus.
     */
    createEventBus: () => Promisable<IEventBus>;
};

/**
 * The `eventBusTestSuite` function simplifies the process of testing your custom implementation of {@link IEventBus | `IEventBus`} with vitest.
 */
export function eventBusTestSuite(settings: EventBusTestSuiteSettings): void {
    const { expect, test, describe, createEventBus, beforeEach: beforeEach_ } = settings;

    const TTL = TimeSpan.fromMilliseconds(50);
    /**
     * Payload of the `add` event used by the generated tests.
     */
    type AddEvent = {
        /**
         * First numeric field of the `add` event payload.
         */
        a: number;
        /**
         * Second numeric field of the `add` event payload.
         */
        b: number;
    };
    /**
     * Payload of the `subtract` event used by the generated tests.
     */
    type SubtractEvent = {
        /**
         * First numeric field of the `subtract` event payload.
         */
        c: number;
        /**
         * Second numeric field of the `subtract` event payload.
         */
        d: number;
    };

    const addSchema = z.object({
        a: z.number().positive(),
        b: z.number().positive(),
    });
    const failingAddSchema = z.object({
        a: z.number().min(100),
        b: z.number().min(100),
    });

    const addToken = eventToken<AddEvent>("add");
    const subtractToken = eventToken<SubtractEvent>("subtract");
    const addSchemaToken = eventToken("add", { schema: addSchema });
    const failingAddSchemaToken = eventToken("add", {
        schema: failingAddSchema,
    });
    const eventTokens = {
        add: addToken,
        subtract: subtractToken,
    };

    let eventBus: IEventBus;
    describe("IEventBus tests:", () => {
        beforeEach_(async () => {
            eventBus = await createEventBus();
        });

        describe("method: addListener, removeListener, dispatch", () => {
            test("Should not call listener when listener is added and event is not triggered", async () => {
                const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                    (_event: AddEvent) => {},
                );

                await eventBus.addListener(addToken, listener);

                expect(listener).toHaveBeenCalledTimes(0);
                await eventBus.removeListener(addToken, listener);
            });
            test(
                "Should call listener 2 times with AddEvent when listener is added and event is triggered 2 times",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.addListener(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(2);
                    expect(listener).toHaveBeenCalledWith(event);
                    await eventBus.removeListener(addToken, listener);
                },
            );
            test(
                "Should not call listener when listener is removed and event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.addListener(addToken, listener);

                    await eventBus.removeListener(addToken, listener);
                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should call listener for each dispatched event when subscribed to multiple events",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<() => void>(() => {});
                    await eventBus.addListener(eventTokens, listener);

                    const addEvent: AddEvent = { a: 1, b: 2 };
                    const subtractEvent: SubtractEvent = { c: 3, d: 4 };
                    await eventBus.dispatch(addToken, addEvent);
                    await eventBus.dispatch(subtractToken, subtractEvent);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(2);
                    expect(listener).toHaveBeenNthCalledWith(1, {
                        type: "add",
                        ...addEvent,
                    });
                    expect(listener).toHaveBeenNthCalledWith(2, {
                        type: "subtract",
                        ...subtractEvent,
                    });
                    await eventBus.removeListener(eventTokens, listener);
                },
            );
            test(
                "Should not call listener for any event when removed from multiple events",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<() => void>(() => {});
                    await eventBus.addListener(eventTokens, listener);
                    await eventBus.removeListener(eventTokens, listener);

                    const addEvent: AddEvent = { a: 1, b: 2 };
                    const subtractEvent: SubtractEvent = { c: 3, d: 4 };
                    await eventBus.dispatch(addToken, addEvent);
                    await eventBus.dispatch(subtractToken, subtractEvent);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should call listener when listener is added with a token schema and event passes validation",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.addListener(addSchemaToken, listener);

                    const event: AddEvent = { a: 1, b: 2 };
                    await eventBus.dispatch(addSchemaToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(1);
                    expect(listener).toHaveBeenCalledWith(event);
                    await eventBus.removeListener(addSchemaToken, listener);
                },
            );
            test(
                "Should reject with ValidationError and not call listener when dispatched event fails token schema",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.addListener(addSchemaToken, listener);

                    await expect(
                        eventBus.dispatch(failingAddSchemaToken, { a: 1, b: 2 }),
                    ).rejects.toThrow(ValidationError);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                    await eventBus.removeListener(addSchemaToken, listener);
                },
            );
        });
        describe("method: subscribe, dispatch", () => {
            test("Should not call listener when listener is added and event is not triggered", async () => {
                const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                    (_event: AddEvent) => {},
                );

                const unsubscribe = await eventBus.subscribe(addToken, listener);
                expect(listener).toHaveBeenCalledTimes(0);

                await unsubscribe();
            });
            test(
                "Should call listener 2 times with AddEvent when listener is added and event is triggered 2 times",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    const unsubscribe = await eventBus.subscribe(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(2);
                    expect(listener).toHaveBeenCalledWith(event);
                    await unsubscribe();
                },
            );
            test(
                "Should not call listener when listener is removed by unsubscribe and event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    const unsubscribe = await eventBus.subscribe(addToken, listener);
                    await unsubscribe();

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should not call listener when listener is removed by removeListener and event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.subscribe(addToken, listener);
                    await eventBus.removeListener(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should call listener for each dispatched event when subscribed to multiple events",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<() => void>(() => {});
                    const unsubscribe = await eventBus.subscribe(eventTokens, listener);

                    const addEvent: AddEvent = { a: 1, b: 2 };
                    const subtractEvent: SubtractEvent = { c: 3, d: 4 };
                    await eventBus.dispatch(addToken, addEvent);
                    await eventBus.dispatch(subtractToken, subtractEvent);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(2);
                    expect(listener).toHaveBeenNthCalledWith(1, {
                        type: "add",
                        ...addEvent,
                    });
                    expect(listener).toHaveBeenNthCalledWith(2, {
                        type: "subtract",
                        ...subtractEvent,
                    });
                    await unsubscribe();
                },
            );
            test(
                "Should not call listener for any event when unsubscribed from multiple events",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<() => void>(() => {});
                    const unsubscribe = await eventBus.subscribe(eventTokens, listener);
                    await unsubscribe();

                    const addEvent: AddEvent = { a: 1, b: 2 };
                    const subtractEvent: SubtractEvent = { c: 3, d: 4 };
                    await eventBus.dispatch(addToken, addEvent);
                    await eventBus.dispatch(subtractToken, subtractEvent);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should not call listener for any event when removed via removeListener from multiple events",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<() => void>(() => {});
                    await eventBus.subscribe(eventTokens, listener);
                    await eventBus.removeListener(eventTokens, listener);

                    const addEvent: AddEvent = { a: 1, b: 2 };
                    const subtractEvent: SubtractEvent = { c: 3, d: 4 };
                    await eventBus.dispatch(addToken, addEvent);
                    await eventBus.dispatch(subtractToken, subtractEvent);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should call listener when subscribed with a token schema and event passes validation",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    const unsubscribe = await eventBus.subscribe(addSchemaToken, listener);

                    const event: AddEvent = { a: 1, b: 2 };
                    await eventBus.dispatch(addSchemaToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(1);
                    expect(listener).toHaveBeenCalledWith(event);
                    await unsubscribe();
                },
            );
            test(
                "Should reject with ValidationError and not call listener when dispatched event fails token schema",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    const unsubscribe = await eventBus.subscribe(addSchemaToken, listener);

                    await expect(
                        eventBus.dispatch(failingAddSchemaToken, { a: 1, b: 2 }),
                    ).rejects.toThrow(ValidationError);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                    await unsubscribe();
                },
            );
        });
        describe("method: subscribeOnce", () => {
            test("Should not call listener when listener is added and event is not triggered", async () => {
                const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                    (_event: AddEvent) => {},
                );

                await eventBus.subscribeOnce(addToken, listener);

                expect(listener).toHaveBeenCalledTimes(0);
            });
            test(
                "Should call listener once with AddEvent when listener is added and event is triggered 2 times",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.subscribeOnce(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledOnce();
                    expect(listener).toHaveBeenCalledWith(event);
                },
            );
            test("Should only listen for event once", { tags: ["Flaky"] }, async () => {
                const listener = vi.fn<() => void>(() => {});
                await eventBus.subscribeOnce(addToken, listener);

                const event: AddEvent = {
                    a: 1,
                    b: 2,
                };
                await eventBus.dispatch(addToken, event);
                await eventBus.dispatch(addToken, event);
                await delay(TTL);

                expect(listener).toHaveBeenCalledOnce();
            });
            test(
                "Should not call listener when listener is removed by unsubscribe function and event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    const unsubscribe = await eventBus.subscribeOnce(addToken, listener);
                    await unsubscribe();

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should not call listener when listener is removed by removeListener method and event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.subscribeOnce(addToken, listener);
                    await eventBus.removeListener(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should call listener once when subscribed once with a token schema and event passes validation",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.subscribeOnce(addSchemaToken, listener);

                    const event: AddEvent = { a: 1, b: 2 };
                    await eventBus.dispatch(addSchemaToken, event);
                    await eventBus.dispatch(addSchemaToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledOnce();
                    expect(listener).toHaveBeenCalledWith(event);
                },
            );
            test(
                "Should reject with ValidationError and not call listener when dispatched event fails token schema",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.subscribeOnce(addSchemaToken, listener);

                    await expect(
                        eventBus.dispatch(failingAddSchemaToken, { a: 1, b: 2 }),
                    ).rejects.toThrow(ValidationError);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                    await eventBus.removeListener(addSchemaToken, listener);
                },
            );
        });
        describe("method: listenOnce", () => {
            test("Should not call listener when listener is added and event is not triggered", async () => {
                const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                    (_event: AddEvent) => {},
                );

                await eventBus.listenOnce(addToken, listener);

                expect(listener).toHaveBeenCalledTimes(0);
            });
            test(
                "Should call listener once with AddEvent when listener is added and event is triggered 2 times",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.listenOnce(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledOnce();
                    expect(listener).toHaveBeenCalledWith(event);
                },
            );
            test(
                "Should not call listener when listener is removed and event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.listenOnce(addToken, listener);
                    await eventBus.removeListener(addToken, listener);

                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
            test(
                "Should call listener once when listened once with a token schema and event passes validation",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.listenOnce(addSchemaToken, listener);

                    const event: AddEvent = { a: 1, b: 2 };
                    await eventBus.dispatch(addSchemaToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledOnce();
                    expect(listener).toHaveBeenCalledWith(event);
                },
            );
            test(
                "Should reject with ValidationError and not call listener when dispatched event fails token schema",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );
                    await eventBus.listenOnce(addSchemaToken, listener);

                    await expect(
                        eventBus.dispatch(failingAddSchemaToken, { a: 1, b: 2 }),
                    ).rejects.toThrow(ValidationError);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                    await eventBus.removeListener(addSchemaToken, listener);
                },
            );
        });
        describe("method: asPromise", () => {
            test("Should not call onfulfilled handler when event is not triggered", () => {
                const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                    (_event: AddEvent) => {},
                );

                void eventBus.asPromise(addToken).then(listener);

                expect(listener).toHaveBeenCalledTimes(0);
            });
            test(
                "Should call onfulfilled with AddEvent when event is triggered",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );

                    void eventBus.asPromise(addToken).then(listener);
                    const event: AddEvent = {
                        a: 1,
                        b: 2,
                    };
                    await eventBus.dispatch(addToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(1);
                    expect(listener).toHaveBeenCalledWith(event);
                },
            );
            test(
                "Should call onfulfilled when event is triggered for a token schema and event passes validation",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );

                    void eventBus.asPromise(addSchemaToken).then(listener);
                    const event: AddEvent = { a: 1, b: 2 };
                    await eventBus.dispatch(addSchemaToken, event);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(1);
                    expect(listener).toHaveBeenCalledWith(event);
                },
            );
            test(
                "Should reject with ValidationError and not call onfulfilled when dispatched event fails token schema",
                { tags: ["Flaky"] },
                async () => {
                    const listener = vi.fn<(_event: { a: number; b: number }) => void>(
                        (_event: AddEvent) => {},
                    );

                    void eventBus.asPromise(addSchemaToken).then(listener);
                    await expect(
                        eventBus.dispatch(failingAddSchemaToken, { a: 1, b: 2 }),
                    ).rejects.toThrow(ValidationError);
                    await delay(TTL);

                    expect(listener).toHaveBeenCalledTimes(0);
                },
            );
        });
    });
}
