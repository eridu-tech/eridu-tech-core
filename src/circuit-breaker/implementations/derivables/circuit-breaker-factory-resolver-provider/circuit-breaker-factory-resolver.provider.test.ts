import { beforeEach, describe, expect, test } from "vitest";

import { NoOpCircuitBreakerAdapter } from "@/circuit-breaker/implementations/adapters/no-op-circuit-breaker-adapter/_module-exports.js";
import { CircuitBreakerFactoryResolver } from "@/circuit-breaker/implementations/derivables/circuit-breaker-factory-resolver/_module.js";
import { circuitBreakerFactoryResolverProvider } from "@/circuit-breaker/implementations/derivables/circuit-breaker-factory-resolver-provider/circuit-breaker-factory-resolver.provider.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: circuitBreakerFactoryResolverProvider",
    { tags: ["Memory", "Derivables", "CircuitBreaker"] },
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
                value: new NoOpCircuitBreakerAdapter(),
            });
            const { circuitBreakerFactoryResolver } =
                container.registerProvider(
                    circuitBreakerFactoryResolverProvider({
                        adapters: {
                            primary: adapterToken,
                        },
                        defaultAdapter: "primary",
                    }),
                );

            await container.init();

            const resolver = container.resolveOrFail(
                circuitBreakerFactoryResolver,
            );

            expect(resolver).toBeInstanceOf(CircuitBreakerFactoryResolver);

            const factory = resolver.use();

            expect(factory).toBeDefined();

            await container.deInit();
        });
    },
);
