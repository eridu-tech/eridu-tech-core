/**
 * @module ExecutionContext
 */

import { NotFoundExecutionContextError } from "@/execution-context/contracts/execution-context.errors.js";
import { TokenMap } from "@/execution-context/implementations/derivables/execution-context/token-map.js";
import {
    callInvocable,
    isInvocable,
    OPTION,
    optionSome,
    resolveLazyable,
} from "@/utilities/_module-exports.js";

import type {
    ContainsPredicate,
    ContextEntry,
    ContextToken,
    DecrementSettings,
    IContext,
    IncrementSettings,
    PutDecrementSettings,
    PutIncrementSettings,
    WhenInvocable,
} from "@/execution-context/contracts/_module-exports.js";
import type { Lazyable, Option } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class Context implements IContext {
    static copy(iterable: Iterable<ContextEntry> = []): IContext {
        return new Context(
            new TokenMap<ContextToken, Option>(
                Array.from(iterable, ([token, value]) => [
                    token,
                    optionSome(value),
                ]),
            ),
        );
    }

    readonly #map: TokenMap<ContextToken, Option>;

    constructor(map = new TokenMap<ContextToken, Option>([])) {
        this.#map = map;
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        for (const [token, option] of this.#map) {
            if (option.type === OPTION.SOME) {
                yield [token, option.value];
            }
        }
    }

    keys(): Iterable<ContextToken> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<ContextToken> {
                for (const [token, option] of map) {
                    if (option.type === OPTION.SOME) {
                        yield token;
                    }
                }
            },
        };
    }

    values(): Iterable<unknown> {
        const map = this.#map;
        return {
            *[Symbol.iterator](): Iterator<unknown> {
                for (const [_token, option] of map) {
                    if (option.type === OPTION.SOME) {
                        yield option.value;
                    }
                }
            },
        };
    }

    contains<TValue>(
        token: ContextToken<Array<TValue>>,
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

    exists<TValue>(token: ContextToken<TValue>): boolean {
        return this.#map.has(token);
    }

    missing<TValue>(token: ContextToken<TValue>): boolean {
        return !this.exists(token);
    }

    get<TValue>(token: ContextToken<TValue>): TValue | null {
        const item = this.#map.get(token);
        if (item === undefined) {
            return null;
        }

        if (item.type === OPTION.NONE) {
            return null;
        }
        return item.value as TValue;
    }

    getOr<TValue>(
        token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue {
        const value = this.get(token);
        if (value === null) {
            return resolveLazyable(defaultValue);
        }
        return value;
    }

    getOrFail<TValue>(token: ContextToken<TValue>): TValue {
        const value = this.get(token);
        if (value === null) {
            throw NotFoundExecutionContextError.create(token);
        }
        return value;
    }

    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        if (!this.exists(token)) {
            this.put(token, value);
        }
        return this;
    }

    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        this.#map.set(token, optionSome(value));
        return this;
    }

    putIncrement(
        token: ContextToken<number>,
        settings: PutIncrementSettings = {},
    ): IContext {
        const { nbr = 1, max = null, initialValue = 0 } = settings;
        const value = this.get(token);
        if (value === null) {
            this.add(
                token,
                max === null ? initialValue : Math.min(initialValue, max),
            );
            return this;
        }
        const newValue = value + nbr;
        this.update(token, max === null ? newValue : Math.min(newValue, max));
        return this;
    }

    putDecrement(
        token: ContextToken<number>,
        settings: PutDecrementSettings = {},
    ): IContext {
        const { nbr = 1, min = null, initialValue = 0 } = settings;
        const value = this.get(token);
        if (value === null) {
            this.add(
                token,
                min === null ? initialValue : Math.max(initialValue, min),
            );
            return this;
        }
        const newValue = value - nbr;
        this.update(token, min === null ? newValue : Math.max(newValue, min));
        return this;
    }

    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        const prevArr = this.get(token);
        if (prevArr === null) {
            this.add(token, values);
            return this;
        }
        this.update(token, [...prevArr, ...values]);
        return this;
    }

    update<TValue>(
        token: ContextToken<TValue>,
        value: NoInfer<TValue>,
    ): IContext {
        if (this.exists(token)) {
            this.put(token, value);
        }
        return this;
    }

    updateIncrement(
        token: ContextToken<number>,
        settings: IncrementSettings = {},
    ): IContext {
        const { nbr = 1, max = null } = settings;
        const value = this.get(token);
        if (value === null) {
            return this;
        }
        const newValue = value + nbr;
        this.update(token, max === null ? newValue : Math.min(newValue, max));
        return this;
    }

    updateDecrement(
        token: ContextToken<number>,
        settings: DecrementSettings = {},
    ): IContext {
        const { nbr = 1, min = null } = settings;
        const value = this.get(token);
        if (value === null) {
            return this;
        }
        const newValue = value - nbr;
        this.update(token, min === null ? newValue : Math.max(newValue, min));
        return this;
    }

    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        const prevArr = this.get(token);
        if (prevArr === null) {
            return this;
        }
        this.update(token, [...prevArr, ...values]);
        return this;
    }

    remove<TValue>(token: ContextToken<TValue>): IContext {
        this.#map.remove(token);
        return this;
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<WhenInvocable>
    ): IContext {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
        return this;
    }
}
