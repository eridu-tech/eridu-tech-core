import type {
    IOtt,
    IOttState,
    OttCreateResult,
    OttCreateSettings,
    OttVerifySettings,
} from "@/ott/contracts/_module-exports.js";
import type { ProxyOttResolverSettings } from "@/ott/impl/core/proxy-ott-resolver/proxy-ott.resolver.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Ott bound to an adapter name that resolves the current `IOttResolver` from
 * the settings callback on every operation.
 *
 * @internal
 */
export class ProxyOtt<TAdapters extends string = string> implements IOtt {
    readonly #settings: ProxyOttResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(settings: ProxyOttResolverSettings<TAdapters>, adapterName: TAdapters | undefined) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    #getOtt(): IOtt {
        return this.#settings.get().use(this.#adapterName);
    }

    create(settings: OttCreateSettings): Promise<OttCreateResult> {
        return this.#getOtt().create(settings);
    }

    verify(settings: OttVerifySettings): Promise<IOttState> {
        return this.#getOtt().verify(settings);
    }

    verifyOrFail(settings: OttVerifySettings): Promise<void> {
        return this.#getOtt().verifyOrFail(settings);
    }

    runOrFail<TValue>(
        settings: OttVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        return this.#getOtt().runOrFail(settings, callback);
    }
}
