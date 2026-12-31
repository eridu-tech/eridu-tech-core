import { Session } from "@/session/impl/core/session/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    ISession,
    ISessionAdapter,
    ISessionResolver,
    SessionData,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { AsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Named registry of session adapters.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type SessionAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, ISessionAdapter>
>;

/**
 * Settings for `SessionResolver`.
 * Registers named session adapters and optionally designates a default.
 */
export type SessionResolverSettings<TAdapters extends string = string> = {
    /**
     * Named registry of session adapters. Each key is an adapter alias and the
     * corresponding value is the adapter instance.
     */
    adapters: SessionAdapters<TAdapters>;

    /**
     * The alias of the adapter used when none is explicitly specified. Must be
     * a key in `adapters`; when omitted, calling `use()` without a name throws
     * `DefaultAdapterNotDefinedError`.
     */
    defaultAdapter?: NoInfer<TAdapters>;
};

/**
 * Session resolver that creates one `Session` per registered adapter during
 * `init()` and delegates session operations to the default adapter.
 *
 * Call `init()` before `use()` or any session method.
 */
export class SessionResolver<TAdapters extends string = string>
    implements ISessionResolver<TAdapters>, IInitizable
{
    readonly #settings: SessionResolverSettings<TAdapters>;
    readonly #sessions = {} as Partial<Record<TAdapters, Session>>;

    constructor(settings: SessionResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    /**
     * Creates a `Session` instance for each registered adapter.
     */
    init(): void {
        for (const adapterName in this.#settings.adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            this.#sessions[adapterName] = new Session({ adapter });
        }
    }

    /**
     * Returns the session for `adapterName`, or for the default adapter when
     * omitted.
     */
    use(adapterName: TAdapters | undefined = this.#settings.defaultAdapter): ISession {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                Session.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const session = this.#sessions[adapterName];
        if (session === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return session;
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
