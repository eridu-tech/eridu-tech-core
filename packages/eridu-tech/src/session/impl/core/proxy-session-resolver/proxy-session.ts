import type { ISession, SessionData } from "@/session/contracts/_module-exports.js";
import type { ProxySessionResolverSettings } from "@/session/impl/core/proxy-session-resolver/proxy-session.resolver.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { AsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Session bound to an adapter name that resolves the current `ISessionResolver`
 * from the settings callback on every operation.
 *
 * @internal
 */
export class ProxySession<TAdapters extends string = string> implements ISession {
    readonly #settings: ProxySessionResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        settings: ProxySessionResolverSettings<TAdapters>,
        adapterName: TAdapters | undefined,
    ) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    #getSession(): ISession {
        return this.#settings.get().use(this.#adapterName);
    }

    get(id: string): Promise<SessionData | null> {
        return this.#getSession().get(id);
    }

    getOr(id: string, defaultValue: AsyncLazyable<SessionData>): Promise<SessionData> {
        return this.#getSession().getOr(id, defaultValue);
    }

    getOrFail(id: string): Promise<SessionData> {
        return this.#getSession().getOrFail(id);
    }

    exists(id: string): Promise<boolean> {
        return this.#getSession().exists(id);
    }

    missing(id: string): Promise<boolean> {
        return this.#getSession().missing(id);
    }

    put(id: string, data: SessionData, expiration: ITimeSpan): Promise<void> {
        return this.#getSession().put(id, data, expiration);
    }

    remove(id: string): Promise<void> {
        return this.#getSession().remove(id);
    }
}
