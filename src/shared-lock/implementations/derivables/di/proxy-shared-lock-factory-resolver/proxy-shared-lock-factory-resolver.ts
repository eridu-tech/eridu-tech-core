/**
 * @module SharedLock
 */

import { v4 } from "uuid";

import { ProxySharedLockFactory } from "@/shared-lock/implementations/derivables/di/proxy-shared-lock-factory-resolver/proxy-shared-lock-factory.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    ISharedLock,
    ISharedLockFactory,
    ISharedLockFactoryResolver,
    SharedLockFactoryCreateSettings,
} from "@/shared-lock/contracts/_module-exports.js";
import type { SharedLockFactorySettingsBase } from "@/shared-lock/implementations/derivables/_module-exports.js";

/**
 * Settings used to construct a {@link ProxySharedLockFactoryResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * The optional `defaultTtl` and `createLockId` settings mirror
 * {@link SharedLockFactorySettingsBase} and fall back to the same defaults as
 * {@link SharedLockFactory} when omitted.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/di"`
 * @group Derivables
 */
export type ProxySharedLockFactoryResolverSettings<
    TAdapters extends string = string,
> = Pick<SharedLockFactorySettingsBase, "defaultTtl" | "createLockId"> & {
    container: Pick<IServiceResolver, "resolveOrFail">;
    resolverToken: DiToken<ISharedLockFactoryResolver<TAdapters>>;
};

/**
 * An {@link ISharedLockFactoryResolver} and {@link ISharedLockFactory} that
 * delegate to a shared lock factory resolver registered in a DI container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation.
 *
 * `use()` returns a lightweight {@link ISharedLockFactory} whose shared locks
 * resolve the container when one of their operations is invoked.
 *
 * @template TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock/di"`
 * @group Derivables
 */
export class ProxySharedLockFactoryResolver<TAdapters extends string = string>
    implements ISharedLockFactoryResolver<TAdapters>, ISharedLockFactory
{
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ISharedLockFactoryResolver<TAdapters>>;
    readonly #settings: Required<
        Pick<SharedLockFactorySettingsBase, "defaultTtl" | "createLockId">
    >;

    constructor(settings: ProxySharedLockFactoryResolverSettings) {
        const {
            container,
            resolverToken,
            createLockId = () => v4(),
            defaultTtl = TimeSpan.fromMinutes(5),
        } = settings;

        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#settings = {
            createLockId,
            defaultTtl,
        };
    }

    use(adapterName?: TAdapters): ISharedLockFactory {
        return new ProxySharedLockFactory(
            this.#container,
            this.#resolverToken,
            adapterName,
            this.#settings,
        );
    }

    create(
        key: string,
        settings: SharedLockFactoryCreateSettings,
    ): ISharedLock {
        return this.use().create(key, settings);
    }
}
