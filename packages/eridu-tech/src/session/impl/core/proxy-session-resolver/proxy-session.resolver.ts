import { ProxySession } from "@/session/impl/core/proxy-session-resolver/proxy-session.js";

import type {
    ISession,
    ISessionResolver,
    SessionData,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { AsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings used to construct a {@link ProxySessionResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 */
export type ProxySessionResolverSettings<TAdapters extends string = string> = ProxyResolverSettings<
    ISessionResolver<TAdapters>
>;

/**
 * An {@link ISessionResolver} and {@link ISession} that delegate to a session
 * resolver resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ISession} that resolves the resolver on
 * each call.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 */
export class ProxySessionResolver<
    TAdapters extends string = string,
> implements ISessionResolver<TAdapters> {
    readonly #settings: ProxySessionResolverSettings<TAdapters>;

    constructor(settings: ProxySessionResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): ISession {
        return new ProxySession(this.#settings, adapterName);
    }

    get(id: string): Promise<SessionData | null> {
        return this.use().get(id);
    }

    getOr(id: string, defaultValue: AsyncLazyable<SessionData>): Promise<SessionData> {
        return this.use().getOr(id, defaultValue);
    }

    getOrFail(id: string): Promise<SessionData> {
        return this.use().getOrFail(id);
    }

    exists(id: string): Promise<boolean> {
        return this.use().exists(id);
    }

    missing(id: string): Promise<boolean> {
        return this.use().missing(id);
    }

    put(id: string, data: SessionData, expiration: ITimeSpan): Promise<void> {
        return this.use().put(id, data, expiration);
    }

    remove(id: string): Promise<void> {
        return this.use().remove(id);
    }
}
