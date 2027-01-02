import type {
    IOtp,
    IOtpState,
    OtpCreateResult,
    OtpCreateSettings,
    OtpVerifySettings,
} from "@/otp/contracts/_module-exports.js";
import type { ProxyOtpResolverSettings } from "@/otp/impl/core/proxy-otp-resolver/proxy-otp.resolver.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Otp bound to an adapter name that resolves the current `IOtpResolver` from
 * the settings callback on every operation.
 *
 * @internal
 */
export class ProxyOtp<TAdapters extends string = string> implements IOtp {
    readonly #settings: ProxyOtpResolverSettings<TAdapters>;
    readonly #adapterName: TAdapters | undefined;

    constructor(settings: ProxyOtpResolverSettings<TAdapters>, adapterName: TAdapters | undefined) {
        this.#settings = settings;
        this.#adapterName = adapterName;
    }

    #getOtp(): IOtp {
        return this.#settings.get().use(this.#adapterName);
    }

    create(settings: OtpCreateSettings): Promise<OtpCreateResult> {
        return this.#getOtp().create(settings);
    }

    verify(settings: OtpVerifySettings): Promise<IOtpState> {
        return this.#getOtp().verify(settings);
    }

    verifyOrFail(settings: OtpVerifySettings): Promise<void> {
        return this.#getOtp().verifyOrFail(settings);
    }

    runOrFail<TValue>(
        settings: OtpVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        return this.#getOtp().runOrFail(settings, callback);
    }
}
