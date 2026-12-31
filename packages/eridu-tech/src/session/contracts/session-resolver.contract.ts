import type { ISession } from "@/session/contracts/session.contract.js";

/**
 * Session resolver contract for selecting and switching between session
 * adapters.
 *
 * `use()` returns the `ISession` for a named adapter, or for the default
 * adapter when no name is given. The session methods on the resolver delegate
 * to the default adapter.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 */
export type ISessionResolver<TAdapters extends string = string> = ISession & {
    /**
     * Returns the session for `adapterName`, or for the default adapter when
     * omitted.
     *
     * @param adapterName - The adapter alias to use. Defaults to the resolver's
     * default adapter.
     * @returns The session bound to the selected adapter.
     * @throws {UnregisteredAdapterError} When `adapterName` is not registered.
     * @throws {DefaultAdapterNotDefinedError} When no name is given and no
     * default adapter is configured.
     */
    use(adapterName?: TAdapters): ISession;
};
