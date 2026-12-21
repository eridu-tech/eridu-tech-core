/**
 * @module EventBus
 */

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { makeSerializableFactory } from "@/execution-context/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import { delay } from "@/utilities/_module-exports.js";

import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vitest";

import type {
    BaseEvent,
    IEventBusAdapter,
} from "@/event-bus/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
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
        createAdapter,
        delayBuffer = TimeSpan.fromMilliseconds(20),
    } = settings;

    let adapter: IEventBusAdapter;
    let makeSerializable: ReturnType<typeof makeSerializableFactory>;

    describe("IEventBusAdapter execution context tests:", () => {
        beforeEach_(async () => {
            const serde = new SuperJsonSerde();
            makeSerializable = makeSerializableFactory(serde);
            adapter = await createAdapter();
        });

        test("Should propagate serializable context entries to listeners", async () => {
            const token = makeSerializable(
                contextToken<string>("eventBusTest"),
            );
            const observed = new Array<string | null>();

            await adapter.addListener("event", (_event: BaseEvent) => {
                observed.push(executionContext.get(token));
            });
            await executionContext.run(() => {
                executionContext.put(token, "value");
                return adapter.dispatch("event", { type: "event" });
            });

            await delay(delayBuffer);
            expect(observed).toEqual(["value"]);
        });
        test("Should propagate multiple serializable context entries", async () => {
            const nameToken = makeSerializable(
                contextToken<string>("eventBusName"),
            );
            const countToken = makeSerializable(
                contextToken<number>("eventBusCount"),
            );
            const observed = new Array<{
                name: string | null;
                count: number | null;
            }>();

            await adapter.addListener("event", (_event: BaseEvent) => {
                observed.push({
                    name: executionContext.get(nameToken),
                    count: executionContext.get(countToken),
                });
            });
            await executionContext.run(() => {
                executionContext.put(nameToken, "Ada");
                executionContext.put(countToken, 2);
                return adapter.dispatch("event", { type: "event" });
            });

            await delay(delayBuffer);
            expect(observed).toEqual([{ name: "Ada", count: 2 }]);
        });
        test("Should not propagate non-serializable context entries", async () => {
            const serializableToken = makeSerializable(
                contextToken<string>("eventBusSerializable"),
            );
            const nonSerializableToken = contextToken<string>(
                "eventBusNonSerializable",
            );
            const observedSerializable = new Array<string | null>();
            const observedNonSerializable = new Array<string | null>();

            await adapter.addListener("event", (_event: BaseEvent) => {
                observedSerializable.push(
                    executionContext.get(serializableToken),
                );
                observedNonSerializable.push(
                    executionContext.get(nonSerializableToken),
                );
            });
            await executionContext.run(() => {
                executionContext.put(serializableToken, "propagated");
                executionContext.put(nonSerializableToken, "local");
                return adapter.dispatch("event", { type: "event" });
            });

            await delay(delayBuffer);
            expect(observedSerializable).toEqual(["propagated"]);
            expect(observedNonSerializable).toEqual([null]);
        });
        test("Should not propagate context when dispatched outside a scope", async () => {
            const token = makeSerializable(
                contextToken<string>("eventBusTest"),
            );
            const observed = new Array<string | null>();

            await adapter.addListener("event", (_event: BaseEvent) => {
                observed.push(executionContext.get(token));
            });
            await adapter.dispatch("event", { type: "event" });

            await delay(delayBuffer);
            expect(observed).toEqual([null]);
        });
    });
}
