import { KyselyOtpAdapter } from "@/otp/impl/adapters/kysely-otp-adapter/kysely-otp.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { KyselyOtpAdapterSettings } from "@/otp/impl/adapters/kysely-otp-adapter/kysely-otp.adapter.js";

/**
 * Settings for {@link kyselyOtpProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type KyselyOtpProviderSettings = EnhancerSetting<KyselyOtpAdapter> &
    ToTokenDeps<Pick<KyselyOtpAdapterSettings, "database">> &
    Omit<KyselyOtpAdapterSettings, "database">;

/**
 * The tokens exposed by {@link kyselyOtpProvider}.
 */
export type KyselyOtpExports = {
    /**
     * The one-time password adapter instance registered by {@link kyselyOtpProvider}.
     */
    kyselyOtp: KyselyOtpAdapter;
};

/**
 * Creates a provider factory that registers a {@link KyselyOtpAdapter}.
 *
 * The one-time password table is created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `kyselyOtp` token.
 */
export function kyselyOtpProvider(
    settings: KyselyOtpProviderSettings,
): ProviderFactory<KyselyOtpExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            kyselyOtp: container.registerFactory({
                label: KyselyOtpAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new KyselyOtpAdapter({
                        database: deps.database,
                        ...rest,
                    });
                },
                onAfterInit: async (adapter) => {
                    await adapter.init();
                },
            }),
        };
    };
}
