/**
 * @module Lock
 */

import { v4 } from "uuid";

import { ProxyLockFactory } from "@/lock/implementations/derivables/proxy-lock-factory-resolver/proxy-lock-factory.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type {
    ILock,
    ILockFactory,
    ILockFactoryResolver,
    LockFactoryCreateSettings,
} from "@/lock/contracts/_module-exports.js";
import type { LockFactorySettingsBase } from "@/lock/implementations/derivables/lock-factory/lock-factory.js";
import type { ProxyResolverSettings } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyLockFactoryResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * The optional `defaultTtl` and `createLockId` settings mirror
 * {@link LockFactorySettingsBase} and fall back to the same defaults as
 * {@link LockFactory} when omitted.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type ProxyLockFactoryResolverSettings<
    TAdapters extends string = string,
> = Pick<LockFactorySettingsBase, "defaultTtl" | "createLockId"> &
    ProxyResolverSettings<ILockFactoryResolver<TAdapters>>;

/**
 * An {@link ILockFactoryResolver} and {@link ILockFactory} that delegate to a
 * lock factory resolver resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ILockFactory} whose locks resolve the
 * resolver when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export class ProxyLockFactoryResolver<
    TAdapters extends string = string,
> implements ILockFactoryResolver<TAdapters> {
    readonly #settings: Required<ProxyLockFactoryResolverSettings<TAdapters>>;

    constructor(settings: ProxyLockFactoryResolverSettings) {
        const {
            get,
            createLockId = () => v4(),
            defaultTtl = TimeSpan.fromMinutes(5),
        } = settings;

        this.#settings = {
            get,
            createLockId,
            defaultTtl,
        };
    }

    use(adapterName?: TAdapters): ILockFactory {
        return new ProxyLockFactory(adapterName, this.#settings);
    }

    create(key: string, settings?: LockFactoryCreateSettings): ILock {
        return this.use().create(key, settings);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
