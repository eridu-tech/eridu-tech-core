import { ProxyOtp } from "@/otp/impl/core/proxy-otp-resolver/proxy-otp.js";

import type {
    IOtp,
    IOtpResolver,
    IOtpState,
    OtpCreateResult,
    OtpCreateSettings,
    OtpVerifySettings,
} from "@/otp/contracts/_module-exports.js";
import type { Promisable, ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyOtpResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 */
export type ProxyOtpResolverSettings<TAdapters extends string = string> = ProxyResolverSettings<
    IOtpResolver<TAdapters>
>;

/**
 * An {@link IOtpResolver} and {@link IOtp} that delegate to an otp resolver
 * resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link IOtp} that resolves the resolver on
 * each call.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 */
export class ProxyOtpResolver<
    TAdapters extends string = string,
> implements IOtpResolver<TAdapters> {
    readonly #settings: ProxyOtpResolverSettings<TAdapters>;

    constructor(settings: ProxyOtpResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    use(adapterName?: TAdapters): IOtp {
        return new ProxyOtp(this.#settings, adapterName);
    }

    create(settings: OtpCreateSettings): Promise<OtpCreateResult> {
        return this.use().create(settings);
    }

    verify(settings: OtpVerifySettings): Promise<IOtpState> {
        return this.use().verify(settings);
    }

    verifyOrFail(settings: OtpVerifySettings): Promise<void> {
        return this.use().verifyOrFail(settings);
    }

    runOrFail<TValue>(
        settings: OtpVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        return this.use().runOrFail(settings, callback);
    }
}
