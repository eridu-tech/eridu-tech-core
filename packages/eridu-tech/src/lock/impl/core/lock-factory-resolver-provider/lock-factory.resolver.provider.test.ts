import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NoOpLockAdapter } from "@/lock/impl/adapters/no-op-lock-adapter/_module-exports.js";
import { lockFactoryResolverProvider } from "@/lock/impl/core/lock-factory-resolver-provider/lock-factory.resolver.provider.js";
import { LockFactoryResolver } from "@/lock/impl/core/lock-factory-resolver/_module.js";

describe(
    "function: lockFactoryResolverProvider",
    { tags: ["Memory", "Core", "Impl", "Lock"] },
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
                value: new NoOpLockAdapter(),
            });
            const { lockFactoryResolver } = container.registerProvider(
                lockFactoryResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(lockFactoryResolver);

            expect(resolver).toBeInstanceOf(LockFactoryResolver);

            const factory = resolver.use();

            expect(factory).toBeDefined();

            await container.deInit();
        });
    },
);
