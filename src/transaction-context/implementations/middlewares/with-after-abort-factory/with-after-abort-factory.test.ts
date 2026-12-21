import { beforeEach, describe, expect, test, vi } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { use } from "@/middleware/implementations/_module-exports.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/no-op-transaction-adapter.js";
import { TransactionContextResolver } from "@/transaction-context/implementations/derivables/_module-exports.js";
import { TransactionContext } from "@/transaction-context/implementations/derivables/transaction-context/transaction-context.js";
import { withAfterAbortFactory } from "@/transaction-context/implementations/middlewares/with-after-abort-factory/with-after-abort-factory.js";

import type { TransactionHookSettings } from "@/transaction-context/contracts/_module-exports.js";

describe(
    "function: withAfterAbortFactory",
    {
        tags: [
            "Memory",
            "Middlewares",
            "Implementations",
            "TransactionContext",
        ],
    },
    () => {
        const transactionContext = TransactionContext.noOp(null);

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        test("Should call the afterAbort method of the transaction context", async () => {
            const spy = vi.spyOn(transactionContext, "afterAbort");

            const withAfterAbort = withAfterAbortFactory(transactionContext);

            function fn(): Promise<void> {
                return Promise.resolve();
            }
            await use(fn, withAfterAbort())();

            expect(spy).toHaveBeenCalledOnce();
        });
        test("Should pass the default settings to the afterAbort method", async () => {
            const spy = vi.spyOn(transactionContext, "afterAbort");

            const withAfterAbort = withAfterAbortFactory(transactionContext);

            function fn(): Promise<void> {
                return Promise.resolve();
            }
            await use(fn, withAfterAbort())();

            expect(spy).toHaveBeenCalledExactlyOnceWith(
                expect.any(Function),
                {},
            );
        });
        test("Should pass the configured settings to the afterAbort method", async () => {
            const spy = vi.spyOn(transactionContext, "afterAbort");

            const withAfterAbort = withAfterAbortFactory(transactionContext);
            const settings = {
                runIfNoTransaction: false,
            } satisfies TransactionHookSettings;

            function fn(): Promise<void> {
                return Promise.resolve();
            }
            await use(fn, withAfterAbort(settings))();

            expect(spy).toHaveBeenCalledExactlyOnceWith(
                expect.any(Function),
                settings,
            );
        });
        test("Should register the hook within a transaction started through the resolver's use method", async () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            const resolver = new TransactionContextResolver<"memory">({
                adapters: { memory: new NoOpTransactionAdapter(null) },
                defaultAdapter: "memory",
                executionContext,
            });
            resolver.init();

            const withAfterAbort = withAfterAbortFactory(resolver);
            const fn = vi.fn((): Promise<void> => Promise.resolve());

            await resolver
                .use("memory")
                .run({
                    scope: async () => {
                        await use(fn, withAfterAbort())();
                        throw new Error("abort transaction");
                    },
                })
                .catch(() => undefined);

            expect(fn).toHaveBeenCalledOnce();
        });
    },
);
