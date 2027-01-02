import { MongodbOtpAdapter } from "@/otp/impl/adapters/mongodb-otp-adapter/mongodb-otp.adapter.js";

import type {
    EnhancerSetting,
    ProviderFactory,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";
import type { MongodbOtpAdapterSettings } from "@/otp/impl/adapters/mongodb-otp-adapter/mongodb-otp.adapter.js";

/**
 * Settings for {@link mongodbOtpProvider}.
 *
 * The `database` setting is a DI token resolved from the container.
 */
export type MongodbOtpProviderSettings = EnhancerSetting<MongodbOtpAdapter> &
    ToTokenDeps<Pick<MongodbOtpAdapterSettings, "database">> &
    Omit<MongodbOtpAdapterSettings, "database">;

/**
 * The tokens exposed by {@link mongodbOtpProvider}.
 */
export type MongodbOtpExports = {
    /**
     * The one-time password adapter instance registered by {@link mongodbOtpProvider}.
     */
    mongodbOtp: MongodbOtpAdapter;
};

/**
 * Creates a provider factory that registers a {@link MongodbOtpAdapter}.
 *
 * The adapter indexes are created after the container is initialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbOtp` token.
 */
export function mongodbOtpProvider(
    settings: MongodbOtpProviderSettings,
): ProviderFactory<MongodbOtpExports> {
    const { database, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodbOtp: container.registerFactory({
                label: MongodbOtpAdapter.name,
                enhance,
                deps: {
                    database,
                },
                factory: (deps) => {
                    return new MongodbOtpAdapter({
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
