/**
 * @module EventBus
 */

import { vi } from "vite-plus/test";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { makeSerializableFactory } from "@/execution-context/implementations/derivables/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import { delay } from "@/utilities/_module-exports.js";

import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

import type { BaseEvent, IEventBusAdapter } from "@/event-bus/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/event-bus/test-utilities"`
 * @group TestUtilities
 */
export type EventBusAdapterExecutionContextTestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    executionContext: IExecutionContext;

    /**
     * Serde used by the adapter, so context tokens can be registered with it.
     */
    serde: ISerdeRegister;
    createAdapter: () => Promisable<IEventBusAdapter>;

    /**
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
 *
 * IMPORT_PATH: `"eridu-tech/event-bus/test-utilities"`
 * @group TestUtilities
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

        test("Should propagate serializable context entries to listeners", async () => {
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
        });
        test("Should propagate multiple serializable context entries", async () => {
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
        });
        test("Should not propagate non-serializable context entries", async () => {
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
        });
        test("Should not propagate context when dispatched outside a scope", async () => {
            const token = makeSerializable(contextToken<string>("eventBusTest"));
            const listener = vi.fn<(_event: BaseEvent) => string | null>((_event: BaseEvent) =>
                executionContext.get(token),
            );

            await adapter.addListener("event", listener);
            await adapter.dispatch("event", { type: "event" });

            await delay(delayBuffer);
            expect(listener).toHaveReturnedTimes(1);
            expect(listener).toHaveReturnedWith(null);
        });
    });
}
