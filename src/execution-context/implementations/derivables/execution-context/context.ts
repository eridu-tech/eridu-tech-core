/**
 * @module ExecutionContext
 */

import { NotFoundExecutionContextError } from "@/execution-context/contracts/execution-context.errors.js";
import { ContextTokenMap } from "@/execution-context/implementations/derivables/execution-context/context-token-map.js";
import {
    callInvocable,
    isInvocable,
    OPTION,
    optionSome,
    resolveLazyable,
    validateSync,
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
 * Mutable in-memory implementation of {@link IContext}.
 *
 * @internal
 */
export class Context implements IContext {
    static copy(iterable: Iterable<ContextEntry> = []): IContext {
        return new Context(
            new ContextTokenMap<Option>(
                Array.from(iterable, ([token, value]) => [
                    token,
                    optionSome(value),
                ]),
            ),
        );
    }

    readonly #map: ContextTokenMap<Option>;

    constructor(map = new ContextTokenMap<Option>([])) {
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

        if (token.schema === undefined) {
            return item.value as TValue;
        }

        return validateSync(token.schema, item.value);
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

    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void {
        if (!this.exists(token)) {
            this.put(token, value);
        }
    }

    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void {
        if (token.schema !== undefined) {
            value = validateSync(token.schema, value);
        }

        this.#map.set(token, optionSome(value));
    }

    putIncrement(
        token: ContextToken<number>,
        settings: PutIncrementSettings = {},
    ): void {
        const { nbr = 1, max = null, initialValue = 0 } = settings;
        const value = this.get(token);
        if (value === null) {
            this.add(
                token,
                max === null ? initialValue : Math.min(initialValue, max),
            );
            return;
        }
        const newValue = value + nbr;
        this.update(token, max === null ? newValue : Math.min(newValue, max));
    }

    putDecrement(
        token: ContextToken<number>,
        settings: PutDecrementSettings = {},
    ): void {
        const { nbr = 1, min = null, initialValue = 0 } = settings;
        const value = this.get(token);
        if (value === null) {
            this.add(
                token,
                min === null ? initialValue : Math.max(initialValue, min),
            );
            return;
        }
        const newValue = value - nbr;
        this.update(token, min === null ? newValue : Math.max(newValue, min));
    }

    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        const prevArr = this.get(token);
        if (prevArr === null) {
            this.add(token, values);
            return;
        }
        this.update(token, [...prevArr, ...values]);
    }

    update<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): void {
        if (this.exists(token)) {
            this.put(token, value);
        }
    }

    updateIncrement(
        token: ContextToken<number>,
        settings: IncrementSettings = {},
    ): void {
        const { nbr = 1, max = null } = settings;
        const value = this.get(token);
        if (value === null) {
            return;
        }
        const newValue = value + nbr;
        this.update(token, max === null ? newValue : Math.min(newValue, max));
    }

    updateDecrement(
        token: ContextToken<number>,
        settings: DecrementSettings = {},
    ): void {
        const { nbr = 1, min = null } = settings;
        const value = this.get(token);
        if (value === null) {
            return;
        }
        const newValue = value - nbr;
        this.update(token, min === null ? newValue : Math.max(newValue, min));
    }

    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        const prevArr = this.get(token);
        if (prevArr === null) {
            return;
        }
        this.update(token, [...prevArr, ...values]);
    }

    remove<TValue>(token: ContextToken<TValue>): void {
        this.#map.remove(token);
    }

    clear(): void {
        this.#map.clear();
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<WhenInvocable>
    ): void {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
    }
}
