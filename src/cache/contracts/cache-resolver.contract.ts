/**
 * @module Cache
 */

import type { ICache } from "@/cache/contracts/cache.contract.js";

/**
 * Cache resolver contract for selecting and switching between cache adapters.
 *
 * `use()` returns the `ICache` for a named adapter, or for the default adapter
 * when no name is given. The cache methods on the resolver delegate to the
 * default adapter.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/cache/contracts"`
 * @group Contracts
 */
export type ICacheResolver<TAdapters extends string = string> = ICache & {
    /**
     * Returns the cache for `adapterName`, or for the default adapter when
     * omitted.
     *
     * @param adapterName - The adapter alias to use; defaults to the resolver's
     * default adapter.
     * @returns The cache bound to the selected adapter.
     * @throws {UnregisteredAdapterError} When `adapterName` is not registered.
     * @throws {DefaultAdapterNotDefinedError} When no name is given and no
     * default adapter is configured.
     */
    use(adapterName?: TAdapters): ICache;
};
