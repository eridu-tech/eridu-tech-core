import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpEventBusAdapter } from "@/event-bus/implementations/adapters/no-op-event-bus-adapter/_module-exports.js";
import { EventBusResolver } from "@/event-bus/implementations/derivables/event-bus-resolver/_module.js";
import { eventBusResolverProvider } from "@/event-bus/implementations/derivables/event-bus-resolver-provider/event-bus-resolver.provider.js";

describe(
    "function: eventBusResolverProvider",
    { tags: ["Memory", "Derivables", "EventBus"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and initialize a resolver from tokenized adapters", async () => {
            const adapterToken = container.registerValue({
                label: "primaryAdapter",
                value: new NoOpEventBusAdapter(),
            });
            const { eventBusResolver } = container.registerProvider(
                eventBusResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(eventBusResolver);

            expect(resolver).toBeInstanceOf(EventBusResolver);

            const dispatcher = resolver.use();

            expect(dispatcher).toBeDefined();

            await container.deInit();
        });
    },
);
