import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/impl/adapters/no-op-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/impl/core/_module-exports.js";
import { NoOpLogAdapter } from "@/log/impl/adapters/no-op-log-adapter/_module-exports.js";
import { logResolverProvider } from "@/log/impl/core/log-resolver-provider/log.resolver.provider.js";
import { LogResolver } from "@/log/impl/core/log-resolver/_module.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe("function: logResolverProvider", { tags: ["Memory", "Core", "Impl", "Log"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and initialize a resolver from tokenized adapters", async () => {
        const { executionContext } = container.registerProvider(
            executionContextProvider({
                adapter: new NoOpExecutionContextAdapter<IContext>(),
            }),
        );
        const adapterToken = container.registerValue({
            label: "primaryAdapter",
            value: new NoOpLogAdapter(),
        });
        const { logResolver } = container.registerProvider(
            logResolverProvider({
                adapters: {
                    primary: adapterToken,
                },
                executionContext,
                defaultAdapter: "primary",
            }),
        );

        await container.init();

        const resolver = container.resolveOrFail(logResolver);

        expect(resolver).toBeInstanceOf(LogResolver);

        const log = resolver.use();

        expect(log).toBeDefined();

        await container.deInit();
    });
});
