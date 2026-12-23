/**
 * @module Log
 */

import type { ILog } from "@/log/contracts/log.contract.js";
import type { OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Log resolver contract for dynamically selecting and switching between
 * log adapters.
 *
 * Typical usage:
 * - Development: Use the console adapter
 * - Testing: Use the no-op adapter
 * - Production: Use an adapter forwarding to your logging backend
 * All without changing application code (just switch the configured adapter).
 *
 * @template TAdapters - Union type of registered adapter names (e.g., "console" | "no-op")
 *
 * IMPORT_PATH: `"eridu-tech/log/contracts"`
 * @group Contracts
 */
export type ILogResolver<TAdapters extends string = string> = ILog & {
    /**
     * Retrieves a log by adapter name.
     * If no adapter name is provided, uses the default registered adapter.
     *
     * @param adapterNames - The name of the adapter to retrieve (optional). If not provided, uses the default adapter.
     * @returns The requested log instance.
     *
     * @throws {UnregisteredAdapterError} If the specified adapter name is not registered.
     * @throws {DefaultAdapterNotDefinedError} If no adapter name is provided and no default adapter is defined.
     */
    use(adapterNames?: OneOrMore<TAdapters>): ILog;
};
