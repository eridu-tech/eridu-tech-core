import { v4 } from "uuid";

import { KeyNotFoundSessionError, sessionToken } from "@/session/contracts/_module-exports.js";
import {
    callInvocable,
    isInvocable,
    resolveLazyable,
    validateSync,
} from "@/utilities/impl/core/_module-exports.js";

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
 */
export class CurrentSession implements ICurrentSession {
    readonly #map: Map<string, unknown>;
    readonly #tokens: Map<string, SessionToken>;
    readonly #session: Pick<ISession, "remove">;
    readonly #createSessionId: Invocable<[], string>;
    #id: string;

    constructor(settings: CurrentSessionSettings) {
        const { id, session, map, createSessionId = () => v4() } = settings;
        this.#id = id;
        this.#session = session;
        this.#map = map;
        this.#tokens = new Map();
        this.#createSessionId = createSessionId;
    }

    get id(): string {
        return this.#id;
    }

    *[Symbol.iterator](): Iterator<SessionEntry> {
        for (const [sessionKey, value] of this.#map) {
            yield [this.#resolveToken(sessionKey), value];
        }
    }

    keys(): Iterable<SessionToken> {
        return [...this.#map.keys()].map((sessionKey) => this.#resolveToken(sessionKey));
    }

    values(): Iterable<unknown> {
        return this.#map.values();
    }

    contains<TValue>(
        token: SessionToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        const arr = this.get(token);
        if (arr === null) {
            return false;
        }
        let predicate: ContainsPredicate<TValue>;
        if (!isInvocable(matchValue)) {
            const value = matchValue;
            predicate = (item_) => item_ === value;
        } else {
            predicate = matchValue;
        }
        for (const item of arr) {
            if (callInvocable(predicate, item)) {
                return true;
            }
        }
        return false;
    }

    exists<TValue>(token: SessionToken<TValue>): boolean {
        return this.#map.has(token.sessionKey);
    }

    missing<TValue>(token: SessionToken<TValue>): boolean {
        return !this.exists(token);
    }

    get<TValue>(token: SessionToken<TValue>): TValue | null {
        const { sessionKey, schema } = token;
        if (!this.#map.has(sessionKey)) {
            return null;
        }
        const value = this.#map.get(sessionKey);
        if (schema === undefined) {
            return value as TValue;
        }
        return validateSync(schema, value as TValue);
    }

    getOr<TValue>(token: SessionToken<TValue>, defaultValue: Lazyable<TValue>): TValue {
        const value = this.get(token);
        if (value === null) {
            return resolveLazyable(defaultValue);
        }
        return value;
    }

    getOrFail<TValue>(token: SessionToken<TValue>): TValue {
        const value = this.get(token);
        if (value === null) {
            throw KeyNotFoundSessionError.create(`Session key "${token.sessionKey}" is not found`);
        }
        return value;
    }

    add<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        if (!this.exists(token)) {
            this.put(token, value);
        }
    }

    put<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        const { sessionKey, schema } = token;
        const validatedValue = schema === undefined ? value : validateSync(schema, value);
        this.#map.set(sessionKey, validatedValue);
        this.#tokens.set(sessionKey, token);
    }

    putIncrement(token: SessionToken<number>, settings: PutIncrementSettings = {}): void {
        const { nbr = 1, max = null, initialValue = 0 } = settings;
        const value = this.get(token);
        if (value === null) {
            this.add(token, max === null ? initialValue : Math.min(initialValue, max));
            return;
        }
        const newValue = value + nbr;
        this.update(token, max === null ? newValue : Math.min(newValue, max));
    }

    putDecrement(token: SessionToken<number>, settings: PutDecrementSettings = {}): void {
        const { nbr = 1, min = null, initialValue = 0 } = settings;
        const value = this.get(token);
        if (value === null) {
            this.add(token, min === null ? initialValue : Math.max(initialValue, min));
            return;
        }
        const newValue = value - nbr;
        this.update(token, min === null ? newValue : Math.max(newValue, min));
    }

    putPush<TValue>(token: SessionToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void {
        const prevArr = this.get(token);
        if (prevArr === null) {
            this.add(token, values);
            return;
        }
        this.update(token, [...prevArr, ...values]);
    }

    update<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        if (this.exists(token)) {
            this.put(token, value);
        }
    }

    updateIncrement(token: SessionToken<number>, settings: IncrementSettings = {}): void {
        const { nbr = 1, max = null } = settings;
        const value = this.get(token);
        if (value === null) {
            return;
        }
        const newValue = value + nbr;
        this.update(token, max === null ? newValue : Math.min(newValue, max));
    }

    updateDecrement(token: SessionToken<number>, settings: DecrementSettings = {}): void {
        const { nbr = 1, min = null } = settings;
        const value = this.get(token);
        if (value === null) {
            return;
        }
        const newValue = value - nbr;
        this.update(token, min === null ? newValue : Math.max(newValue, min));
    }

    updatePush<TValue>(
        token: SessionToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        const prevArr = this.get(token);
        if (prevArr === null) {
            return;
        }
        this.update(token, [...prevArr, ...values]);
    }

    remove<TValue>(token: SessionToken<TValue>): void {
        this.#map.delete(token.sessionKey);
        this.#tokens.delete(token.sessionKey);
    }

    clear(): void {
        this.#map.clear();
        this.#tokens.clear();
    }

    async regenerate(): Promise<void> {
        await this.#session.remove(this.#id);
        this.#id = callInvocable(this.#createSessionId);
    }

    async invalidate(): Promise<void> {
        await this.#session.remove(this.#id);
        this.clear();
        this.#id = callInvocable(this.#createSessionId);
    }

    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
    }

    #resolveToken(sessionKey: string): SessionToken {
        return this.#tokens.get(sessionKey) ?? sessionToken(sessionKey);
    }
}
