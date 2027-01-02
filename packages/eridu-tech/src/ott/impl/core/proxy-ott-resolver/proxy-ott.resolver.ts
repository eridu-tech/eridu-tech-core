import { ProxyOtt } from "@/ott/impl/core/proxy-ott-resolver/proxy-ott.js";

import type {
    IOtt,
    IOttResolver,
    IOttState,
    OttCreateResult,
    OttCreateSettings,
    OttVerifySettings,
} from "@/ott/contracts/_module-exports.js";
import type { Promisable, ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyOttResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 */
export type ProxyOttResolverSettings<TAdapters extends string = string> = ProxyResolverSettings<
    IOttResolver<TAdapters>
>;

/**
 * An {@link IOttResolver} and {@link IOtt} that delegate to an ott resolver
 * resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link IOtt} that resolves the resolver on
 * each call.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 */
export class ProxyOttResolver<
    TAdapters extends string = string,
> implements IOttResolver<TAdapters> {
    readonly #settings: ProxyOttResolverSettings<TAdapters>;

    constructor(settings: ProxyOttResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): IOtt {
        return new ProxyOtt(this.#settings, adapterName);
    }

    create(settings: OttCreateSettings): Promise<OttCreateResult> {
        return this.use().create(settings);
    }

    verify(settings: OttVerifySettings): Promise<IOttState> {
        return this.use().verify(settings);
    }

    verifyOrFail(settings: OttVerifySettings): Promise<void> {
        return this.use().verifyOrFail(settings);
    }

    runOrFail<TValue>(
        settings: OttVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        return this.use().runOrFail(settings, callback);
    }
}
