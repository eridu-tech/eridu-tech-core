/**
 * @module ExecutionContext
 */

import { NotFoundExecutionContextError } from "@/execution-context/contracts/execution-context.errors.js";
import { resolveLazyable } from "@/utilities/_module-exports.js";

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
import type { Lazyable } from "@/utilities/_module-exports.js";

/**
 * Empty context implementation that ignores all writes.
 *
 * @internal
 */
export class NoOpContext implements IContext {
    *[Symbol.iterator](): Iterator<ContextEntry> {}

    keys(): Iterable<ContextToken> {
        return [];
    }

    values(): Iterable<unknown> {
        return [];
    }

    contains<TValue>(
        _token: ContextToken<Array<TValue>>,
        _matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        return false;
    }

    exists<TValue>(_token: ContextToken<TValue>): boolean {
        return false;
    }

    missing<TValue>(_token: ContextToken<TValue>): boolean {
        return true;
    }

    get<TValue>(_token: ContextToken<TValue>): TValue | null {
        return null;
    }

    getOr<TValue>(
        _token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue {
        return resolveLazyable(defaultValue);
    }

    getOrFail<TValue>(token: ContextToken<TValue>): TValue {
        throw NotFoundExecutionContextError.create(token);
    }

    add<TValue>(_token: ContextToken<TValue>, _value: NoInfer<TValue>): void {
        return;
    }

    put<TValue>(_token: ContextToken<TValue>, _value: NoInfer<TValue>): void {
        return;
    }

    putIncrement(
        _token: ContextToken<number>,
        _settings?: PutIncrementSettings,
    ): void {
        return;
    }

    putDecrement(
        _token: ContextToken<number>,
        _settings?: PutDecrementSettings,
    ): void {
        return;
    }

    putPush<TValue>(
        _token: ContextToken<Array<TValue>>,
        ..._values: Array<NoInfer<TValue>>
    ): void {
        return;
    }

    update<TValue>(
        _token: ContextToken<TValue>,
        _value: NoInfer<TValue>,
    ): void {
        return;
    }

    updateIncrement(
        _token: ContextToken<number>,
        _settings?: IncrementSettings,
    ): void {
        return;
    }

    updateDecrement(
        _token: ContextToken<number>,
        _settings?: DecrementSettings,
    ): void {
        return;
    }

    updatePush<TValue>(
        _token: ContextToken<Array<TValue>>,
        ..._values: Array<NoInfer<TValue>>
    ): void {
        return;
    }

    remove<TValue>(_token: ContextToken<TValue>): void {
        return;
    }

    clear(): void {
        return;
    }

    when(
        _condition: Lazyable<boolean>,
        ..._invocables: Array<WhenInvocable>
    ): void {
        return;
    }
}
