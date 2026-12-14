import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/implementations/derivables/_module-exports.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/_module-exports.js";
import { TransactionContextResolver } from "@/transaction-context/implementations/derivables/transaction-context-resolver/_module.js";
import { transactionContextResolverProvider } from "@/transaction-context/implementations/derivables/transaction-context-resolver-provider/transaction-context-resolver.provider.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "function: transactionContextResolverProvider",
    { tags: ["Memory", "Derivables", "TransactionContext"] },
    () => {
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
                value: new NoOpTransactionAdapter({}),
            });
            const { transactionContextResolver } = container.registerProvider(
                transactionContextResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    executionContext,
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(
                transactionContextResolver,
            );

            expect(resolver).toBeInstanceOf(TransactionContextResolver);

            const transactionContext = resolver.use();

            expect(transactionContext).toBeDefined();

            await container.deInit();
        });
    },
);
