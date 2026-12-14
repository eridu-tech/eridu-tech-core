import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/_module-exports.js";
import { memoryEventBusProvider } from "@/event-bus/implementations/adapters/memory-event-bus-provider/_module-exports.js";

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
            const { memoryEventBus } = container.registerProvider(
                memoryEventBusProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryEventBus);
            const listener = vi.fn();
            await adapter.addListener("event", listener);
            await adapter.dispatch("event", { value: 1 });

            expect(adapter).toBeInstanceOf(MemoryEventBusAdapter);
            expect(listener).toHaveBeenCalledWith({ value: 1 });

            await container.deInit();
        });
    },
);
