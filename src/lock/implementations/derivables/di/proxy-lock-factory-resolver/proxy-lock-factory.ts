/**
 * @module Lock
 */

import { ProxyLock } from "@/lock/implementations/derivables/di/proxy-lock-factory-resolver/proxy-lock.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    ILock,
    ILockFactory,
    ILockFactoryResolver,
    LockFactoryCreateSettings,
} from "@/lock/contracts/_module-exports.js";
import type { LockFactorySettingsBase } from "@/lock/implementations/derivables/_module-exports.js";

/**
 * @internal
 */
export class ProxyLockFactory<
    TAdapters extends string = string,
> implements ILockFactory {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ILockFactoryResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;
    readonly #settings: Required<
        Pick<LockFactorySettingsBase, "defaultTtl" | "createLockId">
    >;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<ILockFactoryResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
        settings: Required<
            Pick<LockFactorySettingsBase, "defaultTtl" | "createLockId">
        >,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
        this.#settings = settings;
    }

    create(key: string, settings: LockFactoryCreateSettings = {}): ILock {
        const {
            lockId = callInvocable(this.#settings.createLockId),
            ttl = this.#settings.defaultTtl,
        } = settings;
        return new ProxyLock(
            this.#container,
            this.#resolverToken,
            this.#adapterName,
            key,
            {
                lockId,
                ttl,
            },
        );
    }
}
