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
    ICurrentSessionBase,
    IncrementSettings,
    PutDecrementSettings,
    PutIncrementSettings,
    SessionEntry,
    SessionToken,
    WhenInvocable,
} from "@/session/contracts/_module-exports.js";
import type { Lazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * @internal
 */
export class CurrentSessionBase implements ICurrentSessionBase {
    readonly #map: Map<string, unknown>;
    #id: string;

    constructor(id: string, map: Map<string, unknown>) {
        this.#id = id;
        this.#map = map;
    }

    get id(): string {
        return this.#id;
    }

    *[Symbol.iterator](): Iterator<SessionEntry> {
        for (const [sessionKey, value] of this.#map) {
            yield [sessionKey, value];
        }
    }

    keys(): Iterable<SessionToken> {
        return [...this.#map.keys()].map((sessionKey) => sessionToken(sessionKey));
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
    }

    clear(): void {
        this.#map.clear();
    }

    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
    }

    replaceId(id: string): void {
        this.#id = id;
    }
}
