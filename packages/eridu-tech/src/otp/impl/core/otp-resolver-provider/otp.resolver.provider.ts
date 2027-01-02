import { OtpResolver } from "@/otp/impl/core/otp-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IOtpAdapter } from "@/otp/contracts/_module-exports.js";
import type { OtpResolverSettings } from "@/otp/impl/core/otp-resolver/_module.js";

/**
 * Named registry of otp adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OtpAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<IOtpAdapter>>
>;

/**
 * Settings for {@link otpResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OtpResolverProviderSettings<TAdapters extends string = string> = EnhancerSetting<
    OtpResolver<TAdapters>
> &
    Omit<OtpResolverSettings<TAdapters>, "adapters"> & {
        /**
         * Named registry of otp adapter tokens.
         */
        adapters: OtpAdapterTokens<TAdapters>;
    };

/**
 * The tokens exposed by {@link otpResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OtpResolverExports<TAdapters extends string = string> = {
    /**
     * The otp resolver registered by {@link otpResolverProvider}.
     */
    otpResolver: OtpResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers an {@link OtpResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `otpResolver` token.
 */
export function otpResolverProvider<TAdapters extends string = string>(
    settings: OtpResolverProviderSettings<TAdapters>,
): ProviderFactory<OtpResolverExports<TAdapters>> {
    const { adapters, enhance, ...rest } = settings;
    return (container) => {
        return {
            otpResolver: container.registerFactory({
                label: OtpResolver.name,
                enhance,
                deps: adapters,
                factory: (deps) => {
                    return new OtpResolver<TAdapters>({
                        ...rest,
                        adapters: deps,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
