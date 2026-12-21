import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpLockAdapter } from "@/lock/implementations/adapters/no-op-lock-adapter/_module-exports.js";
import { LockFactoryResolver } from "@/lock/implementations/derivables/lock-factory-resolver/_module.js";
import { lockFactoryResolverProvider } from "@/lock/implementations/derivables/lock-factory-resolver-provider/lock-factory-resolver.provider.js";

describe(
    "function: lockFactoryResolverProvider",
    { tags: ["Memory", "Derivables", "Lock"] },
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
