import type { IOtp } from "@/otp/contracts/otp.contract.js";

/**
 * Otp resolver contract for selecting and switching between otp adapters.
 *
 * `use()` returns the `IOtp` for a named adapter, or for the default adapter
 * when no name is given. The otp methods on the resolver delegate to the
 * default adapter.
 *
 * @typeParam TAdapters - Union of the registered adapter names.
 */
export type IOtpResolver<TAdapters extends string = string> = IOtp & {
    /**
     * Returns the otp for `adapterName`, or for the default adapter when
     * omitted.
     *
     * @param adapterName - The adapter alias to use. Defaults to the resolver's
     * default adapter.
     * @returns The otp bound to the selected adapter.
     * @throws {UnregisteredAdapterError} When `adapterName` is not registered.
     * @throws {DefaultAdapterNotDefinedError} When no name is given and no
     * default adapter is configured.
     */
    use(adapterName?: TAdapters): IOtp;
};
