/**
 * @module TransactionContext
 */

import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    TransactionHookSettings,
    ITransactionContext,
    ITransactionHooks,
} from "@/transaction-context/contracts/_module-exports.js";
import type { TransactionHooks } from "@/transaction-context/implementations/derivables/transaction-context/with-transaction-hooks.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class MultiTransactionHooks implements ITransactionHooks {
    readonly #transactionContexts: Array<ITransactionContext>;

    constructor(transactionContexts: Array<ITransactionContext>) {
        this.#transactionContexts = transactionContexts;
    }

    get #isInTransaction(): boolean {
        return this.#transactionContexts.some(
            (trxCtx) => trxCtx.isInTransaction,
        );
    }

    async #registerHook(
        hook: keyof TransactionHooks,
        asyncInvocable: AsyncLazy<void>,
    ): Promise<void> {
        for (const transactionContext of this.#transactionContexts) {
            await transactionContext[hook](asyncInvocable, {
                runIfNoTransaction: false,
            });
        }
    }

    async #tryRunImmediately(
        asyncInvocable: AsyncLazy<void>,
        settings: TransactionHookSettings = {},
    ): Promise<boolean> {
        const { runIfNoTransaction = true } = settings;
        if (!this.#isInTransaction && runIfNoTransaction) {
            await callInvocable(asyncInvocable);
            return true;
        }
        return false;
    }

    async #runOrRegisterHook(
        hook: keyof TransactionHooks,
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        if (await this.#tryRunImmediately(asyncInvocable, settings)) {
            return;
        }
        await this.#registerHook(hook, asyncInvocable);
    }

    beforeStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#runOrRegisterHook("beforeStart", asyncInvocable, settings);
    }

    afterStart(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#runOrRegisterHook("afterStart", asyncInvocable, settings);
    }

    beforeCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#runOrRegisterHook(
            "beforeCommit",
            asyncInvocable,
            settings,
        );
    }

    afterCommit(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#runOrRegisterHook("afterCommit", asyncInvocable, settings);
    }

    beforeAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#runOrRegisterHook("beforeAbort", asyncInvocable, settings);
    }

    afterAbort(
        asyncInvocable: AsyncLazy<void>,
        settings?: TransactionHookSettings,
    ): Promise<void> {
        return this.#runOrRegisterHook("afterAbort", asyncInvocable, settings);
    }
}
