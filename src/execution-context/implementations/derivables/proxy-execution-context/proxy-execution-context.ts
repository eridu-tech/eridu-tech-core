/**
 * @module ExecutionContext
 */

import { isAsyncIterable } from "@/utilities/_module-exports.js";

import type {
    ContainsPredicate,
    ContextEntry,
    ContextToken,
    DecrementSettings,
    IContext,
    IExecutionContext,
    IncrementSettings,
    PutDecrementSettings,
    PutIncrementSettings,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    Lazyable,
    Invocable,
    InvocableFn,
    ProxyResolverSettings,
} from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyExecutionContext}.
 *
 * `get` is invoked to obtain the underlying execution context on every
 * operation.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 * @group Derivables
 */
export type ProxyExecutionContextSettings =
    ProxyResolverSettings<IExecutionContext>;

/**
 * An {@link IExecutionContext} that delegates to an execution context
 * resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * Mutation methods return an {@link IContext} that reuses the same
 * resolution, so chained mutations apply to one execution context.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 * @group Derivables
 */
export class ProxyExecutionContext implements IExecutionContext {
    readonly #settings: ProxyExecutionContextSettings;

    constructor(settings: ProxyExecutionContextSettings) {
        this.#settings = settings;
    }

    #resolve(): IExecutionContext {
        return this.#settings.get();
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        yield* this.#resolve();
    }

    keys(): Iterable<ContextToken> {
        return this.#resolve().keys();
    }

    values(): Iterable<unknown> {
        return this.#resolve().values();
    }

    isInScope(): boolean {
        return this.#resolve().isInScope();
    }

    run<TValue>(invocable: Invocable<[], TValue>): TValue {
        return this.#resolve().run(invocable);
    }

    runStream<TValue>(iterable: AsyncIterable<TValue>): AsyncIterable<TValue>;
    runStream<TValue>(iterable: Iterable<TValue>): Iterable<TValue>;
    runStream<TValue>(
        iterable: Iterable<TValue> | AsyncIterable<TValue>,
    ): Iterable<TValue> | AsyncIterable<TValue> {
        const executionContext = this.#resolve();
        if (isAsyncIterable(iterable)) {
            return executionContext.runStream(iterable);
        }
        return executionContext.runStream(iterable);
    }

    bind<TArgs extends Array<unknown>, TReturn>(
        fn: Invocable<[...args: TArgs], TReturn>,
    ): InvocableFn<[...args: TArgs], TReturn> {
        return this.#resolve().bind(fn);
    }

    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        return this.#resolve().contains(token, matchValue);
    }

    exists<TValue>(token: ContextToken<TValue>): boolean {
        return this.#resolve().exists(token);
    }

    missing<TValue>(token: ContextToken<TValue>): boolean {
        return this.#resolve().missing(token);
    }

    get<TValue>(token: ContextToken<TValue>): TValue | null {
        return this.#resolve().get(token);
    }

    getOr<TValue>(
        token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue {
        return this.#resolve().getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: ContextToken<TValue>): TValue {
        return this.#resolve().getOrFail(token);
    }

    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        return this.#resolve().add(token, value);
    }

    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        return this.#resolve().put(token, value);
    }

    putIncrement(
        token: ContextToken<number>,
        settings?: PutIncrementSettings,
    ): IContext {
        return this.#resolve().putIncrement(token, settings);
    }

    putDecrement(
        token: ContextToken<number>,
        settings?: PutDecrementSettings,
    ): IContext {
        return this.#resolve().putDecrement(token, settings);
    }

    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        return this.#resolve().putPush(token, ...values);
    }

    update<TValue>(
        token: ContextToken<TValue>,
        value: NoInfer<TValue>,
    ): IContext {
        return this.#resolve().update(token, value);
    }

    updateIncrement(
        token: ContextToken<number>,
        settings?: IncrementSettings,
    ): IContext {
        return this.#resolve().updateIncrement(token, settings);
    }

    updateDecrement(
        token: ContextToken<number>,
        settings?: DecrementSettings,
    ): IContext {
        return this.#resolve().updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        return this.#resolve().updatePush(token, ...values);
    }

    remove<TValue>(token: ContextToken<TValue>): IContext {
        return this.#resolve().remove(token);
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<Invocable<[context: IContext], IContext>>
    ): IContext {
        return this.#resolve().when(condition, ...invocables);
    }
}
