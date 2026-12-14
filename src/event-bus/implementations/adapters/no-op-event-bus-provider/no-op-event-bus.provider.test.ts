import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpEventBusAdapter } from "@/event-bus/implementations/adapters/no-op-event-bus-adapter/_module-exports.js";
import { noOpEventBusProvider } from "@/event-bus/implementations/adapters/no-op-event-bus-provider/_module-exports.js";

describe(
    "function: noOpEventBusProvider",
    { tags: ["Memory", "Implementations", "EventBus"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op event bus adapter", async () => {
            const { noOpEventBus } = container.registerProvider(
                noOpEventBusProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(noOpEventBus);
            await adapter.dispatch("event", { value: 1 });

            expect(adapter).toBeInstanceOf(NoOpEventBusAdapter);

            await container.deInit();
        });
    },
);
