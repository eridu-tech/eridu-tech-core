import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NoOpSemaphoreAdapter } from "@/semaphore/impl/adapters/no-op-semaphore-adapter/_module-exports.js";
import { semaphoreFactoryResolverProvider } from "@/semaphore/impl/core/semaphore-factory-resolver-provider/semaphore-factory.resolver.provider.js";
import { SemaphoreFactoryResolver } from "@/semaphore/impl/core/semaphore-factory-resolver/_module.js";

describe(
    "function: semaphoreFactoryResolverProvider",
    { tags: ["Memory", "Core", "Impl", "Semaphore"] },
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
