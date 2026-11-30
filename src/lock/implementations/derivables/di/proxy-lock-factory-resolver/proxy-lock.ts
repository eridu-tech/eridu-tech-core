/**
 * @module Lock
 */

import { LOCK_CLASS_TAG } from "@/lock/implementations/derivables/lock-factory/lock.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    isInternalSerdeIdentifiable,
    UnexpectedError,
} from "@/utilities/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    ILock,
    ILockFactoryResolver,
    ILockState,
    LockFactoryCreateSettings,
} from "@/lock/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyLock<TAdapters extends string = string> implements ILock {
    #lock: ILock | null = null;

    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ILockFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;
    readonly #resourceKey: string;
    readonly #createSettings: Required<LockFactoryCreateSettings>;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ILockFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
        resourceKey: string,
        createSettings: Required<LockFactoryCreateSettings>,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
        this.#resourceKey = resourceKey;
        this.#createSettings = createSettings;
    }

    #getLock(): ILock {
        const factoryResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        if (this.#lock === null) {
            this.#lock = factoryResolver
                .use(this.#adapterName)
                .create(this.#resourceKey, this.#createSettings);
        }
        return this.#lock;
    }

    internalClassTag(): symbol {
        return LOCK_CLASS_TAG;
    }

    internalSerializationId(): string {
        const lock = this.#getLock();
        if (!isInternalSerdeIdentifiable(lock)) {
            throw UnexpectedError.create(
                "Cannot serialize the resolved lock, it does not implement internal serialization",
            );
        }
        return lock.internalSerializationId();
    }

    get key(): string {
        return this.#resourceKey;
    }

    get id(): string {
        return this.#createSettings.lockId;
    }

    get ttl(): TimeSpan | null {
        return this.#createSettings.ttl === null
            ? null
            : TimeSpan.fromTimeSpan(this.#createSettings.ttl);
    }

    async getState(): Promise<ILockState> {
        return this.#getLock().getState();
    }

    async runOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#getLock().runOrFail(asyncInvocable);
    }

    runStream<TValue>(stream: AsyncIterable<TValue>): ReadableStream<TValue> {
        return this.#getLock().runStream(stream);
    }

    async acquire(): Promise<boolean> {
        return this.#getLock().acquire();
    }

    async acquireOrFail(): Promise<void> {
        return this.#getLock().acquireOrFail();
    }

    async release(): Promise<boolean> {
        return this.#getLock().release();
    }

    async releaseOrFail(): Promise<void> {
        return this.#getLock().releaseOrFail();
    }

    async forceRelease(): Promise<boolean> {
        return this.#getLock().forceRelease();
    }

    async refresh(ttl?: ITimeSpan): Promise<boolean> {
        return this.#getLock().refresh(ttl);
    }

    async refreshOrFail(ttl?: ITimeSpan): Promise<void> {
        return this.#getLock().refreshOrFail(ttl);
    }
}
