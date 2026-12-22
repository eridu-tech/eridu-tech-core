import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { diToken } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import {
    MemoryEventBusAdapter,
    memoryEventBusProvider,
} from "@/event-bus/implementations/adapters/memory-event-bus-adapter/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import {
    ExecutionContext,
    makeSerializableFactory,
} from "@/execution-context/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/_module-exports.js";

import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITransactionHooks } from "@/transaction-context/contracts/_module-exports.js";
import type {
    BaseEvent,
    EventListenerFn,
} from "@/event-bus/contracts/event-bus-adapter.contract.js";

describe(
    "function: memoryEventBusProvider",
    { tags: ["Memory", "Implementations", "EventBus"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory event bus adapter", async () => {
            const { memoryEventBus } = container.registerProvider(memoryEventBusProvider());

            await container.init();

            const adapter = container.resolveOrFail(memoryEventBus);
            const listener = vi.fn<EventListenerFn<BaseEvent>>();
            await adapter.addListener("event", listener);
            await adapter.dispatch("event", { value: 1 });

            expect(adapter).toBeInstanceOf(MemoryEventBusAdapter);
            expect(listener).toHaveBeenCalledWith({ value: 1 });

            await container.deInit();
        });

        test("Should resolve optional executionContext and transactionContext tokens", async () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            const transactionContext = TransactionContext.noOp(null);
            const afterCommitSpy = vi.spyOn(transactionContext, "afterCommit");
            const executionContextToken = container.registerValue({
                label: "executionContext",
                value: executionContext,
            });
            const transactionContextToken = container.registerValue({
                label: "transactionContext",
                value: transactionContext,
            });
            const { memoryEventBus } = container.registerProvider(
                memoryEventBusProvider({
                    executionContext: executionContextToken,
                    transactionContext: transactionContextToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryEventBus);
            const serializableToken = makeSerializableFactory(new SuperJsonSerde())(
                contextToken<string>("eventBusProviderTest"),
            );
            const nonSerializableToken = contextToken<string>(
                "eventBusProviderNonSerializableTest",
            );
            const observedSerializable = new Array<string | null>();
            const observedNonSerializable = new Array<string | null>();
            await adapter.addListener("event", () => {
                observedSerializable.push(executionContext.get(serializableToken));
                observedNonSerializable.push(executionContext.get(nonSerializableToken));
            });
            await executionContext.run(() => {
                executionContext.put(serializableToken, "value");
                executionContext.put(nonSerializableToken, "local");
                return adapter.dispatch("event", { value: 1 });
            });

            expect(observedSerializable).toEqual(["value"]);
            expect(observedNonSerializable).toEqual([null]);
            expect(afterCommitSpy).toHaveBeenCalledTimes(1);

            await container.deInit();
        });

        test("Should allow unregistered optional context tokens", async () => {
            const executionContextToken = diToken<IExecutionContext>("executionContext");
            const transactionContextToken = diToken<ITransactionHooks>("transactionContext");
            const { memoryEventBus } = container.registerProvider(
                memoryEventBusProvider({
                    executionContext: executionContextToken,
                    transactionContext: transactionContextToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryEventBus);
            const listener = vi.fn<EventListenerFn<BaseEvent>>();
            await adapter.addListener("event", listener);
            await adapter.dispatch("event", { value: 1 });

            expect(listener).toHaveBeenCalledWith({ value: 1 });

            await container.deInit();
        });
    },
);
