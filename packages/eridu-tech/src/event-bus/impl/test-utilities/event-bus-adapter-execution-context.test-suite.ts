import { vi } from "vite-plus/test";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { makeSerializableFactory } from "@/execution-context/impl/core/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { delay } from "@/utilities/impl/core/_module-exports.js";

import type { BaseEvent, IEventBusAdapter } from "@/event-bus/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link eventBusAdapterExecutionContextTestSuite} to register
 * execution context propagation tests.
 */
export type EventBusAdapterExecutionContextTestSuiteSettings = {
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
     * Execution context instance used to verify that serializable entries are
     * propagated to listeners.
     */
    executionContext: IExecutionContext;

    /**
     * Serde used by the adapter, so context tokens can be registered with it.
     */
    serde: ISerdeRegister;
    /**
     * Creates the adapter under test.
     * Called once before every test, so each test starts with a fresh adapter.
     */
    createAdapter: () => Promisable<IEventBusAdapter>;

    /**
     * How long the generated tests wait for dispatched events to reach the
     * listener before asserting.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMilliseconds(20)
     * ```
     */
    delayBuffer?: ITimeSpan;
};

/**
 * Simplifies testing execution context propagation for an
 * {@link IEventBusAdapter | `IEventBusAdapter`} implementation with vitest.
 */
export function eventBusAdapterExecutionContextTestSuite(
    settings: EventBusAdapterExecutionContextTestSuiteSettings,
): void {
    const {
        expect,
        test,
        describe,
        beforeEach: beforeEach_,
        executionContext,
        serde,
        createAdapter,
        delayBuffer = TimeSpan.fromMilliseconds(20),
    } = settings;

    let adapter: IEventBusAdapter;
    const makeSerializable = makeSerializableFactory(serde);

    describe("IEventBusAdapter execution context tests:", () => {
        beforeEach_(async () => {
            adapter = await createAdapter();
        });

        test(
            "Should propagate serializable context entries to listeners",
            { tags: ["Flaky"] },
            async () => {
                const token = makeSerializable(contextToken<string>("eventBusTest"));
                const listener = vi.fn<(_event: BaseEvent) => string | null>((_event: BaseEvent) =>
                    executionContext.get(token),
                );

                await adapter.addListener("event", listener);
                await executionContext.run(() => {
                    executionContext.put(token, "value");
                    return adapter.dispatch("event", { type: "event" });
                });

                await delay(delayBuffer);
                expect(listener).toHaveReturnedTimes(1);
                expect(listener).toHaveReturnedWith("value");
            },
        );
        test(
            "Should propagate multiple serializable context entries",
            { tags: ["Flaky"] },
            async () => {
                const nameToken = makeSerializable(contextToken<string>("eventBusName"));
                const countToken = makeSerializable(contextToken<number>("eventBusCount"));
                const listener = vi.fn<
                    (_event: BaseEvent) => { name: string | null; count: number | null }
                >((_event: BaseEvent) => ({
                    name: executionContext.get(nameToken),
                    count: executionContext.get(countToken),
                }));

                await adapter.addListener("event", listener);
                await executionContext.run(() => {
                    executionContext.put(nameToken, "Ada");
                    executionContext.put(countToken, 2);
                    return adapter.dispatch("event", { type: "event" });
                });

                await delay(delayBuffer);
                expect(listener).toHaveReturnedTimes(1);
                expect(listener).toHaveReturnedWith({ name: "Ada", count: 2 });
            },
        );
        test(
            "Should not propagate non-serializable context entries",
            { tags: ["Flaky"] },
            async () => {
                const serializableToken = makeSerializable(
                    contextToken<string>("eventBusSerializable"),
                );
                const nonSerializableToken = contextToken<string>("eventBusNonSerializable");
                const listener = vi.fn<
                    (_event: BaseEvent) => {
                        serializable: string | null;
                        nonSerializable: string | null;
                    }
                >((_event: BaseEvent) => ({
                    serializable: executionContext.get(serializableToken),
                    nonSerializable: executionContext.get(nonSerializableToken),
                }));

                await adapter.addListener("event", listener);
                await executionContext.run(() => {
                    executionContext.put(serializableToken, "propagated");
                    executionContext.put(nonSerializableToken, "local");
                    return adapter.dispatch("event", { type: "event" });
                });

                await delay(delayBuffer);
                expect(listener).toHaveReturnedTimes(1);
                expect(listener).toHaveReturnedWith({
                    serializable: "propagated",
                    nonSerializable: null,
                });
            },
        );
        test(
            "Should not propagate context when dispatched outside a scope",
            { tags: ["Flaky"] },
            async () => {
                const token = makeSerializable(contextToken<string>("eventBusTest"));
                const listener = vi.fn<(_event: BaseEvent) => string | null>((_event: BaseEvent) =>
                    executionContext.get(token),
                );

                await adapter.addListener("event", listener);
                await adapter.dispatch("event", { type: "event" });

                await delay(delayBuffer);
                expect(listener).toHaveReturnedTimes(1);
                expect(listener).toHaveReturnedWith(null);
            },
        );
    });
}
