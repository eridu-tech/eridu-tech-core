import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/implementations/derivables/_module-exports.js";
import { LogResolver } from "@/log/implementations/derivables/log-resolver/_module.js";
import { logResolverProvider } from "@/log/implementations/derivables/log-resolver-provider/log-resolver.provider.js";
import { NoOpLogTransport } from "@/log/implementations/transports/no-op-log-transport/_module-exports.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "function: logResolverProvider",
    { tags: ["Memory", "Derivables", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and initialize a resolver from tokenized transports", async () => {
            const { executionContext } = container.registerProvider(
                executionContextProvider({
                    adapter: new NoOpExecutionContextAdapter<IContext>(),
                }),
            );
            const transportToken = container.registerValue({
                label: "primaryTransport",
                value: new NoOpLogTransport(),
            });
            const { logResolver } = container.registerProvider(
                logResolverProvider({
                    transports: {
                        primary: transportToken,
                    },
                    executionContext,
                    defaultTransport: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(logResolver);

            expect(resolver).toBeInstanceOf(LogResolver);

            const log = resolver.use();

            expect(log).toBeDefined();

            await container.deInit();
        });
    },
);
