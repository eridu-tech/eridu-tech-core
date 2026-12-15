/**
 * @module Semaphore
 */

import { v4 } from "uuid";

import { ProxySemaphoreFactory } from "@/semaphore/implementations/derivables/proxy-semaphore-factory-resolver/proxy-semaphore-factory.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type {
    ISemaphore,
    ISemaphoreFactory,
    ISemaphoreFactoryResolver,
    SemaphoreFactoryCreateSettings,
} from "@/semaphore/contracts/_module-exports.js";
import type { SemaphoreFactorySettingsBase } from "@/semaphore/implementations/derivables/semaphore-factory/semaphore-factory.js";
import type { ProxyResolverSettings } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxySemaphoreFactoryResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * The optional `defaultTtl` and `createSlotId` settings mirror
 * {@link SemaphoreFactorySettingsBase} and fall back to the same defaults as
 * {@link SemaphoreFactory} when omitted.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore"`
 * @group Derivables
 */
export type ProxySemaphoreFactoryResolverSettings<
    TAdapters extends string = string,
> = Pick<SemaphoreFactorySettingsBase, "defaultTtl" | "createSlotId"> &
    ProxyResolverSettings<ISemaphoreFactoryResolver<TAdapters>>;

/**
 * An {@link ISemaphoreFactoryResolver} and {@link ISemaphoreFactory} that
 * delegate to a semaphore factory resolver resolved through the `get`
 * callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ISemaphoreFactory} whose semaphores
 * resolve the resolver when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore"`
 * @group Derivables
 */
export class ProxySemaphoreFactoryResolver<
    TAdapters extends string = string,
> implements ISemaphoreFactoryResolver<TAdapters> {
    readonly #settings: Required<
        ProxySemaphoreFactoryResolverSettings<TAdapters>
    >;

    constructor(settings: ProxySemaphoreFactoryResolverSettings) {
        const {
            get,
            createSlotId = () => v4(),
            defaultTtl = TimeSpan.fromMinutes(5),
        } = settings;

        this.#settings = {
            get,
            createSlotId,
            defaultTtl,
        };
    }

    use(adapterName?: TAdapters): ISemaphoreFactory {
        return new ProxySemaphoreFactory(adapterName, this.#settings);
    }

    create(key: string, settings: SemaphoreFactoryCreateSettings): ISemaphore {
        return this.use().create(key, settings);
    }

    clear(): Promise<void> {
        return this.use().clear();
    }
}
