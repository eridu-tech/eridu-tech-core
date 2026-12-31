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
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { Lazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings for {@link ProxyCurrentSession}.
 *
 * `get` resolves the underlying current session on every operation.
 */
export type ProxyCurrentSessionSettings = ProxyResolverSettings<ICurrentSession>;

/**
 * Current session proxy that delegates to a session resolved via `get`.
 *
 * Useful as a container-provided current session.
 */
export class ProxyCurrentSession implements ICurrentSession {
    readonly #settings: ProxyCurrentSessionSettings;

    constructor(settings: ProxyCurrentSessionSettings) {
        this.#settings = settings;
    }

    #resolve(): ICurrentSession {
        return this.#settings.get();
    }

    get id(): string {
        return this.#resolve().id;
    }

    *[Symbol.iterator](): Iterator<SessionEntry> {
        yield* this.#resolve();
    }

    *keys(): Iterable<SessionToken> {
        yield* this.#resolve().keys();
    }

    *values(): Iterable<unknown> {
        yield* this.#resolve().values();
    }

    contains<TValue>(
        token: SessionToken<Array<TValue>>,
        matchValue: NoInfer<TValue> | ContainsPredicate<TValue>,
    ): boolean {
        return this.#resolve().contains(token, matchValue);
    }

    exists<TValue>(token: SessionToken<TValue>): boolean {
        return this.#resolve().exists(token);
    }

    missing<TValue>(token: SessionToken<TValue>): boolean {
        return this.#resolve().missing(token);
    }

    get<TValue>(token: SessionToken<TValue>): TValue | null {
        return this.#resolve().get(token);
    }

    getOr<TValue>(token: SessionToken<TValue>, defaultValue: Lazyable<TValue>): TValue {
        return this.#resolve().getOr(token, defaultValue);
    }

    getOrFail<TValue>(token: SessionToken<TValue>): TValue {
        return this.#resolve().getOrFail(token);
    }

    add<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#resolve().add(token, value);
    }

    put<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#resolve().put(token, value);
    }

    putIncrement(token: SessionToken<number>, settings?: PutIncrementSettings): void {
        this.#resolve().putIncrement(token, settings);
    }

    putDecrement(token: SessionToken<number>, settings?: PutDecrementSettings): void {
        this.#resolve().putDecrement(token, settings);
    }

    putPush<TValue>(token: SessionToken<Array<TValue>>, ...values: Array<NoInfer<TValue>>): void {
        this.#resolve().putPush(token, ...values);
    }

    update<TValue>(token: SessionToken<TValue>, value: NoInfer<TValue>): void {
        this.#resolve().update(token, value);
    }

    updateIncrement(token: SessionToken<number>, settings?: IncrementSettings): void {
        this.#resolve().updateIncrement(token, settings);
    }

    updateDecrement(token: SessionToken<number>, settings?: DecrementSettings): void {
        this.#resolve().updateDecrement(token, settings);
    }

    updatePush<TValue>(
        token: SessionToken<Array<TValue>>,
        ...values: Array<NoInfer<TValue>>
    ): void {
        this.#resolve().updatePush(token, ...values);
    }

    remove<TValue>(token: SessionToken<TValue>): void {
        this.#resolve().remove(token);
    }

    clear(): void {
        this.#resolve().clear();
    }

    regenerate(): Promise<void> {
        return this.#resolve().regenerate();
    }

    invalidate(): Promise<void> {
        return this.#resolve().invalidate();
    }

    when(condition: Lazyable<boolean>, ...invocables: Array<WhenInvocable>): void {
        this.#resolve().when(condition, ...invocables);
    }
}
