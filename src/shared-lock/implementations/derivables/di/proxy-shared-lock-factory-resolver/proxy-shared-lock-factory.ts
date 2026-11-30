/**
 * @module SharedLock
 */

import { ProxySharedLock } from "@/shared-lock/implementations/derivables/di/proxy-shared-lock-factory-resolver/proxy-shared-lock.js";
import { callInvocable } from "@/utilities/_module-exports.js";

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
 * @internal
 */
export class ProxySharedLockFactory<
    TAdapters extends string = string,
> implements ISharedLockFactory {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ISharedLockFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;
    readonly #settings: Required<
        Pick<SharedLockFactorySettingsBase, "defaultTtl" | "createLockId">
    >;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ISharedLockFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
        settings: Required<
            Pick<SharedLockFactorySettingsBase, "defaultTtl" | "createLockId">
        >,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
        this.#settings = settings;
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
        return new ProxySharedLock(
            this.#container,
            this.#resolverToken,
            this.#adapterName,
            key,
            {
                lockId,
                ttl,
                limit,
            },
        );
    }
}
