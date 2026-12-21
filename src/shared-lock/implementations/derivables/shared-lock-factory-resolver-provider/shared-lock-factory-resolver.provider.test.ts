import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpSharedLockAdapter } from "@/shared-lock/implementations/adapters/no-op-shared-lock-adapter/_module-exports.js";
import { SharedLockFactoryResolver } from "@/shared-lock/implementations/derivables/shared-lock-factory-resolver/_module.js";
import { sharedLockFactoryResolverProvider } from "@/shared-lock/implementations/derivables/shared-lock-factory-resolver-provider/shared-lock-factory-resolver.provider.js";

describe(
    "function: sharedLockFactoryResolverProvider",
    { tags: ["Memory", "Derivables", "SharedLock"] },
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
                value: new NoOpSharedLockAdapter(),
            });
            const { sharedLockFactoryResolver } = container.registerProvider(
                sharedLockFactoryResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(sharedLockFactoryResolver);

            expect(resolver).toBeInstanceOf(SharedLockFactoryResolver);

            const factory = resolver.use();

            expect(factory).toBeDefined();

            await container.deInit();
        });
    },
);
