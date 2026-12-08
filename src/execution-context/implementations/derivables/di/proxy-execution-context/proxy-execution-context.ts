/**
 * @module ExecutionContext
 */

import { isAsyncIterable } from "@/utilities/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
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
} from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyExecutionContext}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/di"`
 * @group Derivables
 */
export type ProxyExecutionContextSettings = {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<IExecutionContext>;
};

/**
 * An {@link IExecutionContext} that delegates to an execution context
 * registered in a DI container.
 *
 * The container resolves `resolverToken` on every operation. Register
 * the service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new execution context per operation, so context values are not shared.
 *
 * Mutation methods return an {@link IContext} that reuses the same
 * resolution, so chained mutations apply to one execution context.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context/di"`
 * @group Derivables
 */
export class ProxyExecutionContext implements IExecutionContext {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IExecutionContext>;

    constructor(settings: ProxyExecutionContextSettings) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    *[Symbol.iterator](): Iterator<ContextEntry> {
        yield* this.#container.resolveOrFail(this.#resolverToken);
    }

    run<TValue>(invocable: Invocable<[], TValue>): TValue {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .run(invocable);
    }

    runStream<TValue>(iterable: AsyncIterable<TValue>): AsyncIterable<TValue>;
    runStream<TValue>(iterable: Iterable<TValue>): Iterable<TValue>;
    runStream<TValue>(
        iterable: Iterable<TValue> | AsyncIterable<TValue>,
    ): Iterable<TValue> | AsyncIterable<TValue> {
        const executionContext = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        if (isAsyncIterable(iterable)) {
            return executionContext.runStream(iterable);
        }
        return executionContext.runStream(iterable);
    }

    bind<TArgs extends Array<unknown>, TReturn>(
        fn: Invocable<[...args: TArgs], TReturn>,
    ): InvocableFn<[...args: TArgs], TReturn> {
        return this.#container.resolveOrFail(this.#resolverToken).bind(fn);
    }

    contains<TValue>(
        token: ContextToken<Array<TValue>>,
        matchValue:
            NoInfer<TValue> | Invocable<[value: NoInfer<TValue>], boolean>,
    ): boolean {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .contains(token, matchValue);
    }

    exists<TValue>(token: ContextToken<TValue>): boolean {
        return this.#container.resolveOrFail(this.#resolverToken).exists(token);
    }

    missing<TValue>(token: ContextToken<TValue>): boolean {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .missing(token);
    }

    get<TValue>(token: ContextToken<TValue>): TValue | null {
        return this.#container.resolveOrFail(this.#resolverToken).get(token);
    }

    getOr<TValue>(
        token: ContextToken<TValue>,
        defaultValue: Lazyable<TValue>,
    ): TValue {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: ContextToken<TValue>): TValue {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .getOrFail(token);
    }

    add<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .add(token, value);
    }

    put<TValue>(token: ContextToken<TValue>, value: NoInfer<TValue>): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .put(token, value);
    }

    putIncrement(
        token: ContextToken<number>,
        settings?: PutIncrementSettings,
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .putIncrement(token, settings);
    }

    putDecrement(
        token: ContextToken<number>,
        settings?: PutDecrementSettings,
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .putDecrement(token, settings);
    }

    putPush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .putPush(token, ...values);
    }

    update<TValue>(
        token: ContextToken<TValue>,
        value: NoInfer<TValue>,
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .update(token, value);
    }

    updateIncrement(
        token: ContextToken<number>,
        settings?: IncrementSettings,
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .updateIncrement(token, settings);
    }

    updateDecrement(
        token: ContextToken<number>,
        settings?: DecrementSettings,
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: ContextToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .updatePush(token, ...values);
    }

    remove<TValue>(token: ContextToken<TValue>): IContext {
        return this.#container.resolveOrFail(this.#resolverToken).remove(token);
    }

    when(
        condition: Lazyable<boolean>,
        ...invocables: Array<Invocable<[context: IContext], IContext>>
    ): IContext {
        return this.#container
            .resolveOrFail(this.#resolverToken)
            .when(condition, ...invocables);
    }
}
