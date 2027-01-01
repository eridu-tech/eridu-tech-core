import { callInvocable, resolveLazyable } from "@/utilities/impl/core/_module-exports.js";

import type {
    ContainsPredicate,
    DecrementSettings,
    ICurrentSession,
    IncrementSettings,
    PutDecrementSettings,
    PutIncrementSettings,
    SessionEntry,
    SessionToken,
    WhenInvocable,
} from "@/session/contracts/_module-exports.js";
import type { CurrentSessionBase } from "@/session/impl/core/current-session/current-session-base.js";
import type { Invocable, Lazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * @internal
 */
export class CookieSession implements ICurrentSession {
    readonly #currentSessionBase: CurrentSessionBase;
    readonly #createSessionId: Invocable<[], string>;

    constructor(currentSessionBase: CurrentSessionBase, createSessionId: Invocable<[], string>) {
        this.#currentSessionBase = currentSessionBase;
        this.#createSessionId = createSessionId;
    }

    *[Symbol.iterator](): Iterator<SessionEntry> {
        yield* this.#currentSessionBase;
    }

    get id(): string {
        return this.#currentSessionBase.id;
    }

    contains<TValue>(
        token: SessionToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        return this.#currentSessionBase.contains(token, matchValue);
    }

    exists<TValue>(token: SessionToken<TValue>): boolean {
        return this.#currentSessionBase.exists(token);
    }

    missing<TValue>(token: SessionToken<TValue>): boolean {
        return this.#currentSessionBase.missing(token);
    }

    get<TValue>(token: SessionToken<TValue>): TValue | null {
        return this.#currentSessionBase.get(token);
    }

    getOr<TValue>(token: SessionToken<TValue>, defaultValue: Lazyable<TValue>): TValue {
        return this.#currentSessionBase.getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: SessionToken<TValue>): TValue {
        return this.#currentSessionBase.getOrFail(token);
    }

    keys(): Iterable<SessionToken> {
        return this.#currentSessionBase.keys();
    }

    values(): Iterable<unknown> {
        return this.#currentSessionBase.values();
    }

    add<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#currentSessionBase.add(token, value);
    }

    put<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#currentSessionBase.put(token, value);
    }

    putIncrement(token: SessionToken<number>, settings?: PutIncrementSettings): void {
        this.#currentSessionBase.putIncrement(token, settings);
    }

    putDecrement(token: SessionToken<number>, settings?: PutDecrementSettings): void {
        this.#currentSessionBase.putDecrement(token, settings);
    }

    putPush<TValue>(token: SessionToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void {
        this.#currentSessionBase.putPush(token, ...values);
    }

    update<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#currentSessionBase.update(token, value);
    }

    updateIncrement(token: SessionToken<number>, settings?: IncrementSettings): void {
        this.#currentSessionBase.updateIncrement(token, settings);
    }

    updateDecrement(token: SessionToken<number>, settings?: DecrementSettings): void {
        this.#currentSessionBase.updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: SessionToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        this.#currentSessionBase.updatePush(token, ...values);
    }

    remove<TValue>(token: SessionToken<TValue>): void {
        this.#currentSessionBase.remove(token);
    }

    clear(): void {
        this.#currentSessionBase.clear();
    }

    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
    }

    regenerate(): Promise<void> {
        this.#currentSessionBase.replaceId(callInvocable(this.#createSessionId));
        return Promise.resolve();
    }

    invalidate(): Promise<void> {
        this.#currentSessionBase.clear();
        this.#currentSessionBase.replaceId(callInvocable(this.#createSessionId));
        return Promise.resolve();
    }
}
