/**
 * @module Lock
 */
import { LockFactory } from "@/lock/implementations/derivables/lock-factory/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

import type {
    ILock,
    ILockFactoryResolver,
    ILockFactory,
    ILockAdapter,
    LockFactoryCreateSettings,
} from "@/lock/contracts/_module-exports.js";
import type { LockFactorySettingsBase } from "@/lock/implementations/derivables/lock-factory/_module.js";
import type { IInitizable } from "@/utilities/_module-exports.js";

/**
 * Configuration for `LockFactoryResolver`.
 * Provide named adapters and optionally select a default.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockAdapters<TAdapters extends string> = Partial<
    Record<TAdapters, ILockAdapter>
>;

/**
 * Configuration for `LockFactoryResolver`.
 * Registers named lock adapters and optionally designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockFactoryResolverSettings<TAdapters extends string> =
    LockFactorySettingsBase & {
        /**
         * Named registry of lock adapters. Each key is an adapter alias and the corresponding value is the adapter instance.
         */
        adapters: LockAdapters<TAdapters>;

        /**
         * The alias of the adapter to use when none is explicitly specified. Must be a key in the `adapters` map.
         */
        defaultAdapter?: NoInfer<TAdapters>;
    };

/**
 * Resolves named lock adapters to factories.
 * Call `init()` before selecting a factory.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export class LockFactoryResolver<TAdapters extends string = string>
    implements ILockFactoryResolver<TAdapters>, IInitizable
{
    readonly #settings: LockFactoryResolverSettings<TAdapters>;

    constructor(settings: LockFactoryResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    readonly #factories = {} as Partial<Record<TAdapters, LockFactory>>;

    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const factory = new LockFactory({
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
    ): ILockFactory {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                LockFactory.name,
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

    create(key: string, settings?: LockFactoryCreateSettings): ILock {
        return this.use().create(key, settings);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
