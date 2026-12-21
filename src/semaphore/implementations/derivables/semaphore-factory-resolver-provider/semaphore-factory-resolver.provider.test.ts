import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpSemaphoreAdapter } from "@/semaphore/implementations/adapters/no-op-semaphore-adapter/_module-exports.js";
import { SemaphoreFactoryResolver } from "@/semaphore/implementations/derivables/semaphore-factory-resolver/_module.js";
import { semaphoreFactoryResolverProvider } from "@/semaphore/implementations/derivables/semaphore-factory-resolver-provider/semaphore-factory-resolver.provider.js";

describe(
    "function: semaphoreFactoryResolverProvider",
    { tags: ["Memory", "Derivables", "Semaphore"] },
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
                value: new NoOpSemaphoreAdapter(),
            });
            const { semaphoreFactoryResolver } = container.registerProvider(
                semaphoreFactoryResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(semaphoreFactoryResolver);

            expect(resolver).toBeInstanceOf(SemaphoreFactoryResolver);

            const factory = resolver.use();

            expect(factory).toBeDefined();

            await container.deInit();
        });
    },
);
