import type { IOtt } from "@/ott/contracts/ott.contract.js";

/**
 * Ott resolver contract for selecting and switching between ott adapters.
 *
 * `use()` returns the `IOtt` for a named adapter, or for the default adapter
 * when no name is given. The ott methods on the resolver delegate to the
 * default adapter.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 */
export type IOttResolver<TAdapters extends string = string> = IOtt & {
    /**
     * Returns the ott for `adapterName`, or for the default adapter when
     * omitted.
     *
     * @param adapterName - The adapter alias to use. Defaults to the resolver's
     * default adapter.
     * @returns The ott bound to the selected adapter.
     * @throws {UnregisteredAdapterError} When `adapterName` is not registered.
     * @throws {DefaultAdapterNotDefinedError} When no name is given and no
     * default adapter is configured.
     */
    use(adapterName?: TAdapters): IOtt;
};
