import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/_module-exports.js";
import { withTransactionHooksAdapter } from "@/transaction-context/implementations/derivables/transaction-context/with-transaction-hooks.js";

import type { ITransaction } from "@/transaction-context/contracts/_module-exports.js";
import type { TransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context/with-transaction-hooks.js";

type Client = { readonly value: string };

const baseClient: Client = { value: "base" };
const transactionClient: Client = { value: "transaction" };

describe(
    "function: withTransactionHooksAdapter",
    { tags: ["Derivables", "Implementations", "TransactionContext"] },
    () => {
        let adapter: NoOpTransactionAdapter<Client>;

        beforeEach(() => {
            adapter = new NoOpTransactionAdapter<Client>(baseClient);
        });

        describe("method: start", () => {
            test("Should call the adapter start method exactly once", async () => {
                const start = vi.spyOn(adapter, "start").mockResolvedValue(null);
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await enhanced.start();

                expect(start).toHaveBeenCalledOnce();
            });
            test("Should return null after reading beforeStart hooks when the adapter starts no transaction", async () => {
                const getHooks = vi.fn<() => TransactionHooks>((): TransactionHooks => ({
                    beforeStart: [],
                    afterStart: [],
                    beforeCommit: [],
                    afterCommit: [],
                    beforeAbort: [],
                    afterAbort: [],
                }));
                vi.spyOn(adapter, "start").mockResolvedValue(null);
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(getHooks),
                );

                await expect(enhanced.start()).resolves.toBeNull();

                expect(getHooks).toHaveBeenCalledOnce();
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
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();

                expect(result?.client).toBe(transactionClient);
            });
            test("Should run beforeStart hooks before the adapter starts the transaction", async () => {
                const beforeStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const start = vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [beforeStart],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await enhanced.start();

                expect(beforeStart).toHaveBeenCalledOnce();
                expect(beforeStart.mock.invocationCallOrder[0]).toBeLessThan(
                    start.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should run every beforeStart hook in registration order", async () => {
                const firstBeforeStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondBeforeStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [firstBeforeStart, secondBeforeStart],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await enhanced.start();

                expect(firstBeforeStart.mock.invocationCallOrder[0]).toBeLessThan(
                    secondBeforeStart.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should run beforeStart hooks when the adapter starts no transaction", async () => {
                const beforeStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const afterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue(null);
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [beforeStart],
                        afterStart: [afterStart],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await expect(enhanced.start()).resolves.toBeNull();

                expect(beforeStart).toHaveBeenCalledOnce();
                expect(afterStart).not.toHaveBeenCalled();
            });
            test("Should not start the transaction when a beforeStart hook throws", async () => {
                const failure = new Error("beforeStart failed");
                const firstBeforeStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const secondBeforeStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const afterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const start = vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [firstBeforeStart, secondBeforeStart],
                        afterStart: [afterStart],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const error = await enhanced.start().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(firstBeforeStart).toHaveBeenCalledOnce();
                expect(secondBeforeStart).not.toHaveBeenCalled();
                expect(start).not.toHaveBeenCalled();
                expect(afterStart).not.toHaveBeenCalled();
            });
            test("Should run afterStart hooks after the adapter starts the transaction", async () => {
                const afterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const start = vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [afterStart],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await enhanced.start();

                expect(afterStart).toHaveBeenCalledOnce();
                expect(start.mock.invocationCallOrder[0]).toBeLessThan(
                    afterStart.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should run every afterStart hook in registration order", async () => {
                const firstAfterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondAfterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [firstAfterStart, secondAfterStart],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await enhanced.start();

                expect(firstAfterStart.mock.invocationCallOrder[0]).toBeLessThan(
                    secondAfterStart.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not run afterStart hooks when the adapter starts no transaction", async () => {
                const afterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue(null);
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [afterStart],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                await expect(enhanced.start()).resolves.toBeNull();

                expect(afterStart).not.toHaveBeenCalled();
            });
            test("Should not run the remaining afterStart hooks when one throws", async () => {
                const failure = new Error("afterStart failed");
                const firstAfterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const secondAfterStart = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [firstAfterStart, secondAfterStart],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const error = await enhanced.start().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(firstAfterStart).toHaveBeenCalledOnce();
                expect(secondAfterStart).not.toHaveBeenCalled();
            });
        });
        describe("method: commit", () => {
            test("Should run beforeCommit hooks, the commit method and afterCommit hooks in order", async () => {
                const beforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const commit = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                const afterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit,
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [beforeCommit],
                        afterCommit: [afterCommit],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                await result?.commit();

                expect(beforeCommit).toHaveBeenCalledOnce();
                expect(beforeCommit.mock.invocationCallOrder[0]).toBeLessThan(
                    commit.mock.invocationCallOrder[0] as number,
                );
                expect(commit.mock.invocationCallOrder[0]).toBeLessThan(
                    afterCommit.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should run every beforeCommit and afterCommit hook in registration order", async () => {
                const firstBeforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondBeforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const firstAfterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondAfterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [firstBeforeCommit, secondBeforeCommit],
                        afterCommit: [firstAfterCommit, secondAfterCommit],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                await result?.commit();

                expect(firstBeforeCommit.mock.invocationCallOrder[0]).toBeLessThan(
                    secondBeforeCommit.mock.invocationCallOrder[0] as number,
                );
                expect(secondBeforeCommit.mock.invocationCallOrder[0]).toBeLessThan(
                    firstAfterCommit.mock.invocationCallOrder[0] as number,
                );
                expect(firstAfterCommit.mock.invocationCallOrder[0]).toBeLessThan(
                    secondAfterCommit.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not run afterCommit hooks when commit fails", async () => {
                const failure = new Error("commit failed");
                const beforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const afterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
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
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [beforeCommit],
                        afterCommit: [afterCommit],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.commit().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(beforeCommit).toHaveBeenCalledOnce();
                expect(commit).toHaveBeenCalledOnce();
                expect(afterCommit).not.toHaveBeenCalled();
            });
            test("Should not call commit or afterCommit hooks when a beforeCommit hook fails", async () => {
                const failure = new Error("beforeCommit failed");
                const beforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const afterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const commit = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit,
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [beforeCommit],
                        afterCommit: [afterCommit],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.commit().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(commit).not.toHaveBeenCalled();
                expect(afterCommit).not.toHaveBeenCalled();
            });
            test("Should not run the remaining beforeCommit hooks when one throws", async () => {
                const failure = new Error("beforeCommit failed");
                const firstBeforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const secondBeforeCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const commit = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit,
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [firstBeforeCommit, secondBeforeCommit],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.commit().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(firstBeforeCommit).toHaveBeenCalledOnce();
                expect(secondBeforeCommit).not.toHaveBeenCalled();
                expect(commit).not.toHaveBeenCalled();
            });
            test("Should not run the remaining afterCommit hooks when one throws", async () => {
                const failure = new Error("afterCommit failed");
                const firstAfterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const secondAfterCommit = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const commit = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit,
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [firstAfterCommit, secondAfterCommit],
                        beforeAbort: [],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.commit().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(commit).toHaveBeenCalledOnce();
                expect(firstAfterCommit).toHaveBeenCalledOnce();
                expect(secondAfterCommit).not.toHaveBeenCalled();
            });
        });
        describe("method: abort", () => {
            test("Should run beforeAbort hooks, the abort method and afterAbort hooks in order", async () => {
                const beforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const abort = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                const afterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort,
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [beforeAbort],
                        afterAbort: [afterAbort],
                    })),
                );

                const result = await enhanced.start();
                await result?.abort();

                expect(beforeAbort).toHaveBeenCalledOnce();
                expect(beforeAbort.mock.invocationCallOrder[0]).toBeLessThan(
                    abort.mock.invocationCallOrder[0] as number,
                );
                expect(abort.mock.invocationCallOrder[0]).toBeLessThan(
                    afterAbort.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should run every beforeAbort and afterAbort hook in registration order", async () => {
                const firstBeforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondBeforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const firstAfterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const secondAfterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [firstBeforeAbort, secondBeforeAbort],
                        afterAbort: [firstAfterAbort, secondAfterAbort],
                    })),
                );

                const result = await enhanced.start();
                await result?.abort();

                expect(firstBeforeAbort.mock.invocationCallOrder[0]).toBeLessThan(
                    secondBeforeAbort.mock.invocationCallOrder[0] as number,
                );
                expect(secondBeforeAbort.mock.invocationCallOrder[0]).toBeLessThan(
                    firstAfterAbort.mock.invocationCallOrder[0] as number,
                );
                expect(firstAfterAbort.mock.invocationCallOrder[0]).toBeLessThan(
                    secondAfterAbort.mock.invocationCallOrder[0] as number,
                );
            });
            test("Should not run afterAbort hooks when abort fails", async () => {
                const failure = new Error("abort failed");
                const beforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const afterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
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
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [beforeAbort],
                        afterAbort: [afterAbort],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.abort().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(beforeAbort).toHaveBeenCalledOnce();
                expect(abort).toHaveBeenCalledOnce();
                expect(afterAbort).not.toHaveBeenCalled();
            });
            test("Should not call abort or afterAbort hooks when a beforeAbort hook fails", async () => {
                const failure = new Error("beforeAbort failed");
                const beforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const afterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const abort = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort,
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [beforeAbort],
                        afterAbort: [afterAbort],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.abort().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(abort).not.toHaveBeenCalled();
                expect(afterAbort).not.toHaveBeenCalled();
            });
            test("Should not run the remaining beforeAbort hooks when one throws", async () => {
                const failure = new Error("beforeAbort failed");
                const firstBeforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const secondBeforeAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const abort = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort,
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [firstBeforeAbort, secondBeforeAbort],
                        afterAbort: [],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.abort().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(firstBeforeAbort).toHaveBeenCalledOnce();
                expect(secondBeforeAbort).not.toHaveBeenCalled();
                expect(abort).not.toHaveBeenCalled();
            });
            test("Should not run the remaining afterAbort hooks when one throws", async () => {
                const failure = new Error("afterAbort failed");
                const firstAfterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.reject(failure),
                );
                const secondAfterAbort = vi.fn<() => Promise<void>>((): Promise<void> =>
                    Promise.resolve(),
                );
                const abort = vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve());
                vi.spyOn(adapter, "start").mockResolvedValue({
                    client: transactionClient,
                    commit: vi.fn<() => Promise<void>>((): Promise<void> => Promise.resolve()),
                    abort,
                });
                const enhanced = withPlugin(
                    adapter,
                    withTransactionHooksAdapter<Client, Client>(() => ({
                        beforeStart: [],
                        afterStart: [],
                        beforeCommit: [],
                        afterCommit: [],
                        beforeAbort: [],
                        afterAbort: [firstAfterAbort, secondAfterAbort],
                    })),
                );

                const result = await enhanced.start();
                const error = await result?.abort().catch((reason: unknown) => reason);

                expect(error).toBe(failure);
                expect(abort).toHaveBeenCalledOnce();
                expect(firstAfterAbort).toHaveBeenCalledOnce();
                expect(secondAfterAbort).not.toHaveBeenCalled();
            });
        });
    },
);
