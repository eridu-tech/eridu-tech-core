/**
 * @module SharedLock
 */

import { v4 } from "uuid";

import { ProxySharedLockFactory } from "@/shared-lock/implementations/derivables/proxy-shared-lock-factory-resolver/proxy-shared-lock-factory.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type {
    ISharedLock,
    ISharedLockFactory,
    ISharedLockFactoryResolver,
    SharedLockFactoryCreateSettings,
} from "@/shared-lock/contracts/_module-exports.js";
import type { SharedLockFactorySettingsBase } from "@/shared-lock/implementations/derivables/shared-lock-factory/shared-lock-factory.js";
import type { ProxyResolverSettings } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxySharedLockFactoryResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * The optional `defaultTtl` and `createLockId` settings mirror
 * {@link SharedLockFactorySettingsBase} and fall back to the same defaults as
 * {@link SharedLockFactory} when omitted.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export type ProxySharedLockFactoryResolverSettings<
    TAdapters extends string = string,
> = Pick<SharedLockFactorySettingsBase, "defaultTtl" | "createLockId"> &
    ProxyResolverSettings<ISharedLockFactoryResolver<TAdapters>>;

/**
 * An {@link ISharedLockFactoryResolver} and {@link ISharedLockFactory} that
 * delegate to a shared lock factory resolver resolved through the `get`
 * callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ISharedLockFactory} whose shared locks
 * resolve the resolver when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export class ProxySharedLockFactoryResolver<
    TAdapters extends string = string,
> implements ISharedLockFactoryResolver<TAdapters> {
    readonly #settings: Required<
        ProxySharedLockFactoryResolverSettings<TAdapters>
    >;

    constructor(settings: ProxySharedLockFactoryResolverSettings) {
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

    use(adapterName?: TAdapters): ISharedLockFactory {
        return new ProxySharedLockFactory(adapterName, this.#settings);
    }

    create(
        key: string,
        settings: SharedLockFactoryCreateSettings,
    ): ISharedLock {
        return this.use().create(key, settings);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
