/**
 * @module Lock
 */

import { ProxyLock } from "@/lock/implementations/derivables/proxy-lock-factory-resolver/proxy-lock.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    ILock,
    ILockFactory,
    LockFactoryCreateSettings,
} from "@/lock/contracts/_module-exports.js";
import type { ProxyLockFactoryResolverSettings } from "@/lock/implementations/derivables/proxy-lock-factory-resolver/proxy-lock-factory-resolver.js";

/**
 * @internal
 */
export class ProxyLockFactory<
    TAdapters extends string = string,
> implements ILockFactory {
    readonly #adapterName: TAdapters | undefined;
    readonly #settings: Required<ProxyLockFactoryResolverSettings<TAdapters>>;

    constructor(
        adapterName: TAdapters | undefined,
        settings: Required<ProxyLockFactoryResolverSettings<TAdapters>>,
    ) {
        this.#adapterName = adapterName;
        this.#settings = settings;
    }

    create(key: string, settings: LockFactoryCreateSettings = {}): ILock {
        const {
            lockId = callInvocable(this.#settings.createLockId),
            ttl = this.#settings.defaultTtl,
        } = settings;
        return new ProxyLock(this.#settings, this.#adapterName, key, {
            lockId,
            ttl,
        });
    }

    clear(): Promise<void> {
        return this.#settings.get().use(this.#adapterName).clear();
    }
}
