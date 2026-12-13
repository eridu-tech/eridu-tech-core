/**
 * @module ExecutionContext
 */

import { NotFoundExecutionContextError } from "@/execution-context/contracts/execution-context.errors.js";
import { ToOptionsIterable } from "@/execution-context/implementations/derivables/execution-context/to-options-iterable.js";
import {
    callInvocable,
    isInvocable,
    OPTION,
    optionSome,
    resolveLazyable,
} from "@/utilities/_module-exports.js";

import type {
    ContextEntry,
    ContextToken,
    DecrementSettings,
    IContext,
    IncrementSettings,
    PutDecrementSettings,
    PutIncrementSettings,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    Invocable,
    Lazyable,
    Option,
} from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ContextEntryIterable implements Iterable<ContextEntry> {
    readonly #iterable: Iterable<[ContextToken, Option]>;

    constructor(iterable: Iterable<[ContextToken, Option]>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        for (const [token, option] of this.#iterable) {
            if (option.type === "some") {
                yield [token, option.value];
            }
        }
    }
}

/**
 * @internal
 */
export class Context implements IContext {
    static copy(iterable: Iterable<ContextEntry> = []): IContext {
        return new Context(new Map(new ToOptionsIterable(iterable)));
    }

    readonly #map: Map<ContextToken, Option>;

    constructor(map: Map<ContextToken, Option>) {
        this.#map = map;
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        yield* new ContextEntryIterable(this.#map);
    }

    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue:
            NoInfer<TValue> | Invocable<[value: NoInfer<TValue>], boolean>,
    ): boolean {
        const arr = this.get(token);
        if (arr === null) {
            return false;
        }
        let predicate: Invocable<[value: NoInfer<TValue>], boolean>;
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
        this.#map.delete(token);
        return this;
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<Invocable<[context: IContext], IContext>>
    ): IContext {
        if (resolveLazyable(condition)) {
            for (const invocable of invocables) {
                callInvocable(invocable, this);
            }
        }
        return this;
    }
}
