/**
 * @module Semaphore
 */

import { v4 } from "uuid";

import { ProxySemaphoreFactory } from "@/semaphore/implementations/derivables/di/proxy-semaphore-factory-resolver/proxy-semaphore-factory.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    ISemaphore,
    ISemaphoreFactory,
    ISemaphoreFactoryResolver,
    SemaphoreFactoryCreateSettings,
} from "@/semaphore/contracts/_module-exports.js";
import type { SemaphoreFactorySettingsBase } from "@/semaphore/implementations/derivables/_module-exports.js";

/**
 * Settings used to construct a {@link ProxySemaphoreFactoryResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * The optional `defaultTtl` and `createSlotId` settings mirror
 * {@link SemaphoreFactorySettingsBase} and fall back to the same defaults as
 * {@link SemaphoreFactory} when omitted.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/di"`
 * @group Derivables
 */
export type ProxySemaphoreFactoryResolverSettings<
    TAdapters extends string = string,
> = Pick<SemaphoreFactorySettingsBase, "defaultTtl" | "createSlotId"> & {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<ISemaphoreFactoryResolver<TAdapters>>;
};

/**
 * An {@link ISemaphoreFactoryResolver} and {@link ISemaphoreFactory} that
 * delegate to a semaphore factory resolver registered in a DI container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation.
 *
 * `use()` returns a lightweight {@link ISemaphoreFactory} whose semaphores
 * resolve the container when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/semaphore/di"`
 * @group Derivables
 */
export class ProxySemaphoreFactoryResolver<TAdapters extends string = string>
    implements ISemaphoreFactoryResolver<TAdapters>, ISemaphoreFactory
{
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ISemaphoreFactoryResolver<TAdapters>>;
    readonly #settings: Required<
        Pick<SemaphoreFactorySettingsBase, "defaultTtl" | "createSlotId">
    >;

    constructor(settings: ProxySemaphoreFactoryResolverSettings) {
        const {
            container,
            resolverToken,
            createSlotId = () => v4(),
            defaultTtl = TimeSpan.fromMinutes(5),
        } = settings;

        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#settings = {
            createSlotId,
            defaultTtl,
        };
    }

    use(adapterName?: TAdapters): ISemaphoreFactory {
        return new ProxySemaphoreFactory(
            this.#container,
            this.#resolverToken,
            adapterName,
            this.#settings,
        );
    }

    create(key: string, settings: SemaphoreFactoryCreateSettings): ISemaphore {
        return this.use().create(key, settings);
    }
}
