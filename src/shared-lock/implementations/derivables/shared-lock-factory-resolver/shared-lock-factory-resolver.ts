/**
 * @module SharedLock
 */

import { SharedLockFactory } from "@/shared-lock/implementations/derivables/shared-lock-factory/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type {
    ISharedLock,
    ISharedLockFactoryResolver,
    ISharedLockAdapter,
    ISharedLockFactory,
    SharedLockFactoryCreateSettings,
} from "@/shared-lock/contracts/_module-exports.js";
import type { SharedLockFactorySettingsBase } from "@/shared-lock/implementations/derivables/shared-lock-factory/_module.js";
import type { IInitizable } from "@/utilities/_module-exports.js";

/**
 * Configuration for `SharedLockFactoryResolver`.
 * Provide named adapters and optionally select a default.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export type SharedLockAdapters<TAdapters extends string> = Partial<
    Record<TAdapters, ISharedLockAdapter>
>;

/**
 * Configuration for `SharedLockFactoryResolver`.
 * Registers named shared-lock adapters and optionally designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export type SharedLockFactoryResolverSettings<TAdapters extends string> =
    SharedLockFactorySettingsBase & {
        /**
         * Named registry of shared-lock adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
         */
        adapters: SharedLockAdapters<TAdapters>;

        /**
         * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
         */
        defaultAdapter?: NoInfer<TAdapters>;
    };

/**
 * Resolves named shared-lock adapters to factories.
 * Call `init()` before selecting a factory.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export class SharedLockFactoryResolver<TAdapters extends string = string>
    implements ISharedLockFactoryResolver<TAdapters>, IInitizable
{
    readonly #settings: SharedLockFactoryResolverSettings<TAdapters>;

    constructor(settings: SharedLockFactoryResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    readonly #factories = {} as Partial<Record<TAdapters, SharedLockFactory>>;

    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const factory = new SharedLockFactory({
                ...rest,
                adapter,
                serializationId: adapterName,
            });
            factory.init();
            this.#factories[adapterName] = factory;
        }
    }

    use(
        adapterName: TAdapters | undefined = this.#settings.defaultAdapter,
    ): ISharedLockFactory {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                SharedLockFactory.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const factory = this.#factories[adapterName];
        if (factory === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return factory;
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
