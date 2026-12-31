import { v4 } from "uuid";

import { CurrentSessionBase } from "@/session/impl/core/current-session/current-session-base.js";
import { callInvocable, resolveLazyable } from "@/utilities/impl/core/_module-exports.js";

import type {
    ContainsPredicate,
    DecrementSettings,
    ICurrentSession,
    IncrementSettings,
    ISession,
    PutDecrementSettings,
    PutIncrementSettings,
    SessionEntry,
    SessionToken,
    WhenInvocable,
} from "@/session/contracts/_module-exports.js";
import type { Invocable, Lazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Configuration for the {@link CurrentSession} class.
 *
 * @internal
 */
export type CurrentSessionSettings = {
    /**
     * The unique identifier of the current session.
     */
    id: string;

    /**
     * The session store used when rotating or invalidating the session.
     */
    session: Pick<ISession, "remove">;

    /**
     * Initial session values.
     */
    map: Map<string, unknown>;

    /**
     * Creates session ids for `regenerate()` and `invalidate()`.
     *
     * @default
     * ```ts
     * import { v4 } from "uuid";
     *
     * () => v4()
     * ```
     */
    createSessionId?: Invocable<[], string>;
};

/**
 * Mutable in-memory implementation of {@link ICurrentSession}.
 *
 * @internal
 */
export class CurrentSession implements ICurrentSession {
    readonly #internal: CurrentSessionBase;
    readonly #session: Pick<ISession, "remove">;
    readonly #createSessionId: Invocable<[], string>;

    constructor(settings: CurrentSessionSettings) {
        const { id, map, session, createSessionId = () => v4() } = settings;
        this.#internal = new CurrentSessionBase(id, map);
        this.#session = session;
        this.#createSessionId = createSessionId;
    }

    get id(): string {
        return this.#internal.id;
    }

    *[Symbol.iterator](): Iterator<SessionEntry> {
        yield* this.#internal;
    }

    keys(): Iterable<SessionToken> {
        return this.#internal.keys();
    }

    values(): Iterable<unknown> {
        return this.#internal.values();
    }

    contains<TValue>(
        token: SessionToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        return this.#internal.contains(token, matchValue);
    }

    exists<TValue>(token: SessionToken<TValue>): boolean {
        return this.#internal.exists(token);
    }

    missing<TValue>(token: SessionToken<TValue>): boolean {
        return this.#internal.missing(token);
    }

    get<TValue>(token: SessionToken<TValue>): TValue | null {
        return this.#internal.get(token);
    }

    getOr<TValue>(token: SessionToken<TValue>, defaultValue: Lazyable<TValue>): TValue {
        return this.#internal.getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: SessionToken<TValue>): TValue {
        return this.#internal.getOrFail(token);
    }

    add<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#internal.add(token, value);
    }

    put<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#internal.put(token, value);
    }

    putIncrement(token: SessionToken<number>, settings: PutIncrementSettings = {}): void {
        this.#internal.putIncrement(token, settings);
    }

    putDecrement(token: SessionToken<number>, settings: PutDecrementSettings = {}): void {
        this.#internal.putDecrement(token, settings);
    }

    putPush<TValue>(token: SessionToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void {
        this.#internal.putPush(token, ...values);
    }

    update<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#internal.update(token, value);
    }

    updateIncrement(token: SessionToken<number>, settings: IncrementSettings = {}): void {
        this.#internal.updateIncrement(token, settings);
    }

    updateDecrement(token: SessionToken<number>, settings: DecrementSettings = {}): void {
        this.#internal.updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: SessionToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        this.#internal.updatePush(token, ...values);
    }

    remove<TValue>(token: SessionToken<TValue>): void {
        this.#internal.remove(token);
    }

    clear(): void {
        this.#internal.clear();
    }

    async regenerate(): Promise<void> {
        await this.#session.remove(this.id);
        this.#internal.replaceId(callInvocable(this.#createSessionId));
    }

    async invalidate(): Promise<void> {
        await this.#session.remove(this.id);
        this.clear();
        this.#internal.replaceId(callInvocable(this.#createSessionId));
    }

    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
    }
}
