/**
 * @module Semaphore
 */

import { SEMAPHORE_CLASS_TAG } from "@/semaphore/implementations/derivables/semaphore-factory/semaphore.js";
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
    ISemaphore,
    ISemaphoreFactoryResolver,
    ISemaphoreState,
    SemaphoreFactoryCreateSettings,
} from "@/semaphore/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { AsyncLazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxySemaphore<
    TAdapters extends string = string,
> implements ISemaphore {
    #semaphore: ISemaphore | null = null;

    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ISemaphoreFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;
    readonly #resourceKey: string;
    readonly #createSettings: Required<SemaphoreFactoryCreateSettings>;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ISemaphoreFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
        resourceKey: string,
        createSettings: Required<SemaphoreFactoryCreateSettings>,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
        this.#resourceKey = resourceKey;
        this.#createSettings = createSettings;
    }

    #getSemaphore(): ISemaphore {
        const factoryResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        if (this.#semaphore === null) {
            this.#semaphore = factoryResolver
                .use(this.#adapterName)
                .create(this.#resourceKey, this.#createSettings);
        }
        return this.#semaphore;
    }

    internalClassTag(): symbol {
        return SEMAPHORE_CLASS_TAG;
    }

    internalSerializationId(): string {
        const semaphore = this.#getSemaphore();
        if (!isInternalSerdeIdentifiable(semaphore)) {
            throw UnexpectedError.create(
                "Cannot serialize the resolved semaphore, it does not implement internal serialization",
            );
        }
        return semaphore.internalSerializationId();
    }

    get key(): string {
        return this.#resourceKey;
    }

    get id(): string {
        return this.#createSettings.slotId;
    }

    get ttl(): TimeSpan | null {
        return this.#createSettings.ttl === null
            ? null
            : TimeSpan.fromTimeSpan(this.#createSettings.ttl);
    }

    get limit(): number {
        return this.#createSettings.limit;
    }

    async getState(): Promise<ISemaphoreState> {
        return this.#getSemaphore().getState();
    }

    async runOrFail<TValue = void>(
        asyncInvocable: AsyncLazy<TValue>,
    ): Promise<TValue> {
        return this.#getSemaphore().runOrFail(asyncInvocable);
    }

    runStream<TValue>(stream: AsyncIterable<TValue>): ReadableStream<TValue> {
        return this.#getSemaphore().runStream(stream);
    }

    async acquire(): Promise<boolean> {
        return this.#getSemaphore().acquire();
    }

    async acquireOrFail(): Promise<void> {
        return this.#getSemaphore().acquireOrFail();
    }

    async release(): Promise<boolean> {
        return this.#getSemaphore().release();
    }

    async releaseOrFail(): Promise<void> {
        return this.#getSemaphore().releaseOrFail();
    }

    async forceReleaseAll(): Promise<boolean> {
        return this.#getSemaphore().forceReleaseAll();
    }

    async refresh(ttl?: ITimeSpan): Promise<boolean> {
        return this.#getSemaphore().refresh(ttl);
    }

    async refreshOrFail(ttl?: ITimeSpan): Promise<void> {
        return this.#getSemaphore().refreshOrFail(ttl);
    }
}
