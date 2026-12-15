/**
 * @module SharedLock
 */

import { ProxySharedLock } from "@/shared-lock/implementations/derivables/proxy-shared-lock-factory-resolver/proxy-shared-lock.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    ISharedLock,
    ISharedLockFactory,
    SharedLockFactoryCreateSettings,
} from "@/shared-lock/contracts/_module-exports.js";
import type { ProxySharedLockFactoryResolverSettings } from "@/shared-lock/implementations/derivables/proxy-shared-lock-factory-resolver/proxy-shared-lock-factory-resolver.js";

/**
 * @internal
 */
export class ProxySharedLockFactory<
    TAdapters extends string = string,
> implements ISharedLockFactory {
    readonly #settings: Required<
        ProxySharedLockFactoryResolverSettings<TAdapters>
    >;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        adapterName: TAdapters | undefined,
        settings: Required<ProxySharedLockFactoryResolverSettings<TAdapters>>,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    create(
        key: string,
        settings: SharedLockFactoryCreateSettings,
    ): ISharedLock {
        const {
            lockId = callInvocable(this.#settings.createLockId),
            ttl = this.#settings.defaultTtl,
            limit,
        } = settings;
        return new ProxySharedLock(this.#settings, this.#adapterName, key, {
            lockId,
            ttl,
            limit,
        });
    }

    clear(): Promise<void> {
        return this.#settings.get().use(this.#adapterName).clear();
    }
}
