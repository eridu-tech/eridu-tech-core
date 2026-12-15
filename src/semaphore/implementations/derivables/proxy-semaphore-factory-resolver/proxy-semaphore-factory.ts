/**
 * @module Semaphore
 */

import { ProxySemaphore } from "@/semaphore/implementations/derivables/proxy-semaphore-factory-resolver/proxy-semaphore.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    ISemaphore,
    ISemaphoreFactory,
    SemaphoreFactoryCreateSettings,
} from "@/semaphore/contracts/_module-exports.js";
import type { ProxySemaphoreFactoryResolverSettings } from "@/semaphore/implementations/derivables/proxy-semaphore-factory-resolver/proxy-semaphore-factory-resolver.js";

/**
 * @internal
 */
export class ProxySemaphoreFactory<
    TAdapters extends string = string,
> implements ISemaphoreFactory {
    readonly #settings: Required<
        ProxySemaphoreFactoryResolverSettings<TAdapters>
    >;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        adapterName: TAdapters | undefined,
        settings: Required<ProxySemaphoreFactoryResolverSettings<TAdapters>>,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    create(key: string, settings: SemaphoreFactoryCreateSettings): ISemaphore {
        const {
            slotId = callInvocable(this.#settings.createSlotId),
            ttl = this.#settings.defaultTtl,
            limit,
        } = settings;
        return new ProxySemaphore(this.#settings, this.#adapterName, key, {
            slotId,
            ttl,
            limit,
        });
    }

    clear(): Promise<void> {
        return this.#settings.get().use(this.#adapterName).clear();
    }
}
