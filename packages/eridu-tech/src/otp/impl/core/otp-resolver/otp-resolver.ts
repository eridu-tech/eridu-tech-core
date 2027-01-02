import { Otp } from "@/otp/impl/core/otp/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    IOtp,
    IOtpAdapter,
    IOtpResolver,
    IOtpState,
    OtpCreateResult,
    OtpCreateSettings,
    OtpVerifySettings,
} from "@/otp/contracts/_module-exports.js";
import type { OtpSettingsBase } from "@/otp/impl/core/otp/_module.js";
import type { IInitizable, Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Named registry of otp adapters.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OtpAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, IOtpAdapter>
>;

/**
 * Settings for `OtpResolver`.
 * Registers named otp adapters and optionally designates a default.
 */
export type OtpResolverSettings<TAdapters extends string = string> = OtpSettingsBase & {
    /**
     * Named registry of otp adapters. Each key is an adapter alias and the
     * corresponding value is the adapter instance.
     */
    adapters: OtpAdapters<TAdapters>;

    /**
     * The alias of the adapter used when none is explicitly specified. Must be
     * a key in `adapters`; when omitted, calling `use()` without a name throws
     * `DefaultAdapterNotDefinedError`.
     */
    defaultAdapter?: NoInfer<TAdapters>;
};

/**
 * Otp resolver that creates one `Otp` per registered adapter during `init()`
 * and delegates otp operations to the default adapter.
 *
 * Call `init()` before `use()` or any otp method.
 */
export class OtpResolver<TAdapters extends string = string>
    implements IOtpResolver<TAdapters>, IInitizable
{
    readonly #settings: OtpResolverSettings<TAdapters>;
    readonly #otps = {} as Partial<Record<TAdapters, Otp>>;

    constructor(settings: OtpResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    /**
     * Creates an `Otp` instance for each registered adapter.
     */
    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            this.#otps[adapterName] = new Otp({
                ...rest,
                adapter,
            });
        }
    }

    /**
     * Returns the otp for `adapterName`, or for the default adapter when
     * omitted.
     */
    use(adapterName: TAdapters | undefined = this.#settings.defaultAdapter): IOtp {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                Otp.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const otp = this.#otps[adapterName];
        if (otp === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return otp;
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
