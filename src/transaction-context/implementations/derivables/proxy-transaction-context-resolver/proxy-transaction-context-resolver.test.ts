import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/no-op-transaction-adapter.js";
import { ProxyTransactionContextResolver } from "@/transaction-context/implementations/derivables/proxy-transaction-context-resolver/proxy-transaction-context-resolver.js";
import { TransactionContextResolver } from "@/transaction-context/implementations/derivables/transaction-context-resolver/transaction-context-resolver.js";

import type { Mock } from "vitest";

import type { ITransactionAdapter } from "@/transaction-context/contracts/_module-exports.js";

describe(
    "class: ProxyTransactionContextResolver",
    { tags: ["Derivables", "Implementations", "TransactionContext"] },
    () => {
        type Adapters = "adapter1" | "adapter2";
        let transactionContext: ProxyTransactionContextResolver<Adapters>;
        let container: Container;
        let start1: Mock<ITransactionAdapter["start"]>;
        let start2: Mock<ITransactionAdapter["start"]>;

        beforeEach(async () => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });

            const adapter1 = new NoOpTransactionAdapter(null);
            start1 = vi.spyOn(adapter1, "start");

            const adapter2 = new NoOpTransactionAdapter(null);
            start2 = vi.spyOn(adapter2, "start");

            const token = container.registerFactory({
                label: "transactionContextResolver",
                factory: () => {
                    const resolver = new TransactionContextResolver<Adapters>({
                        adapters: {
                            adapter1,
                            adapter2,
                        },
                        defaultAdapter: "adapter1",
                        executionContext,
                    });
                    return resolver;
                },
                onAfterInit: (factory) => {
                    factory.init();
                },
                deps: {},
            });
            transactionContext = new ProxyTransactionContextResolver<Adapters>({
                get: () => {
                    return container.resolveOrFail(token);
                },
            });

            await container.init();
        });

        test("Default adapter:", async () => {
            await transactionContext.run({ scope: async () => {} });

            expect(start1).toHaveBeenCalledExactlyOnceWith();
            expect(start2).not.toHaveBeenCalled();
        });
        test("Adapter 1:", async () => {
            await transactionContext
                .use("adapter1")
                .run({ scope: async () => {} });

            expect(start1).toHaveBeenCalledExactlyOnceWith();
            expect(start2).not.toHaveBeenCalled();
        });
        test("Adapter 2:", async () => {
            await transactionContext
                .use("adapter2")
                .run({ scope: async () => {} });

            expect(start2).toHaveBeenCalledExactlyOnceWith();
            expect(start1).not.toHaveBeenCalled();
        });
        test("Runs afterCommit callbacks for different adapters:", async () => {
            const afterCommit1 = vi.fn(() => Promise.resolve());

            await transactionContext.use("adapter1").run({
                scope: async () => {
                    await transactionContext.afterCommit(afterCommit1);
                },
            });
            expect(afterCommit1).toHaveBeenCalledOnce();

            const afterCommit2 = vi.fn(() => Promise.resolve());
            await transactionContext.use("adapter2").run({
                scope: async () => {
                    await transactionContext.afterCommit(afterCommit2);
                },
            });
            expect(afterCommit2).toHaveBeenCalledOnce();
        });
    },
);
