import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/implementations/derivables/_module-exports.js";
import { TracerResolver } from "@/tracer/implementations/derivables/tracer-resolver/_module.js";
import { tracerResolverProvider } from "@/tracer/implementations/derivables/tracer-resolver-provider/tracer-resolver.provider.js";
import { OtelTracerTransport } from "@/tracer/implementations/transports/otel-tracer-transport/_module-exports.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "function: tracerResolverProvider",
    { tags: ["Memory", "Derivables", "Tracer"] },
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
                value: new OtelTracerTransport(),
            });
            const { tracerResolver } = container.registerProvider(
                tracerResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(tracerResolver);

            expect(resolver).toBeInstanceOf(TracerResolver);
            expect(resolver.use()).toBeDefined();

            await container.deInit();
        });

        test("Should resolve the execution context token when provided", async () => {
            const { executionContext } = container.registerProvider(
                executionContextProvider({
                    adapter: new NoOpExecutionContextAdapter<IContext>(),
                }),
            );
            const adapterToken = container.registerValue({
                label: "primaryAdapter",
                value: new OtelTracerTransport(),
            });
            const { tracerResolver } = container.registerProvider(
                tracerResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    executionContext,
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(tracerResolver);

            expect(resolver).toBeInstanceOf(TracerResolver);
            expect(resolver.use()).toBeDefined();

            await container.deInit();
        });
    },
);
