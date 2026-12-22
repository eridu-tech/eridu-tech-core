import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import {
    AbortTransactionError,
    CommitTransactionError,
    StartTransactionError,
} from "@/transaction-context/contracts/_module-exports.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/_module-exports.js";
import { withCatchTransactionAdapterErrors } from "@/transaction-context/implementations/derivables/transaction-context/with-catch-transaction-adapter-errors.js";

import type { ITransaction } from "@/transaction-context/contracts/_module-exports.js";

type Client = { readonly value: string };

const baseClient: Client = { value: "base" };
const transactionClient: Client = { value: "transaction" };

describe(
    "function: withCatchTransactionAdapterErrors",
    { tags: ["Derivables", "Implementations", "TransactionContext"] },
    () => {
        let adapter: NoOpTransactionAdapter<Client>;

        beforeEach(() => {
            adapter = new NoOpTransactionAdapter<Client>(baseClient);
            vi.clearAllMocks();
            vi.resetAllMocks();
        });

        describe("method: start", () => {
            test("Should call the adapter start method exactly once", async () => {
                const start = vi.spyOn(adapter, "start").mockResolvedValue(null);
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                await enhanced.start();

                expect(start).toHaveBeenCalledOnce();
            });
            test("Should return null when the adapter starts no transaction", async () => {
                vi.spyOn(adapter, "start").mockResolvedValue(null);
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                await expect(enhanced.start()).resolves.toBeNull();
            });
            test("Should return the transaction with its client when start succeeds", async () => {
                const transaction: ITransaction<Client> = {
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                };
                vi.spyOn(adapter, "start").mockResolvedValue(transaction);
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                const result = await enhanced.start();

                expect(result?.client).toBe(transactionClient);
            });
            test("Should invoke the mock commit and abort methods when the returned transaction is used", async () => {
                const commit = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                const abort = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit,
                    abort,
                });
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                const result = await enhanced.start();
                await result?.commit();
                await result?.abort();

                expect(commit).toHaveBeenCalledOnce();
                expect(abort).toHaveBeenCalledOnce();
            });
            test("Should throw StartTransactionError with the original cause when start fails", async () => {
                const failure = new Error("start failed");
                vi.spyOn(adapter, "start").mockRejectedValue(failure);
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                const error = await enhanced.start().catch((reason: unknown) => reason);

                expect(error).toBeInstanceOf(StartTransactionError);
                expect((error as Error).cause).toBe(failure);
            });
        });
        describe("method: commit", () => {
            test("Should throw CommitTransactionError with the original cause when commit fails", async () => {
                const failure = new Error("commit failed");
                const commit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit,
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                const result = await enhanced.start();
                const error = await result?.commit().catch((reason: unknown) => reason);

                expect(commit).toHaveBeenCalledOnce();
                expect(error).toBeInstanceOf(CommitTransactionError);
                expect((error as Error).cause).toBe(failure);
            });
        });
        describe("method: abort", () => {
            test("Should throw AbortTransactionError with the original cause when abort fails", async () => {
                const failure = new Error("abort failed");
                const abort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort,
                });
                const enhanced = withPlugin(
                    adapter,
                    withCatchTransactionAdapterErrors<Client, Client>(),
                );

                const result = await enhanced.start();
                const error = await result?.abort().catch((reason: unknown) => reason);

                expect(abort).toHaveBeenCalledOnce();
                expect(error).toBeInstanceOf(AbortTransactionError);
                expect((error as Error).cause).toBe(failure);
            });
        });
    },
);
