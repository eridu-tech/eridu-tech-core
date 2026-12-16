import { MongoClient } from "mongodb";

import type { MongoClientOptions } from "mongodb";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/mongodb-provider"`
 * @group Implementations
 */
export type MongodbProviderSettings = EnhancerSetting<MongoClient> &
    Partial<MongoClientOptions> & {
        url: string;

        /**
         * Whether to connect right after the container is initialized.
         *
         * @default true
         */
        eagerConnect?: boolean;
    };

/**
 * The tokens exposed by {@link mongodbProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/mongodb-provider"`
 * @group Implementations
 */
export type MongodbExports = {
    mongodb: MongoClient;
};

/**
 * Creates a provider factory that registers a MongoDB client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodb` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/mongodb-provider"`
 * @group Implementations
 */
export function mongodbProvider(
    settings: MongodbProviderSettings,
): ProviderFactory<MongodbExports> {
    const { url, eagerConnect = true, enhance, ...rest } = settings;
    return (container) => {
        return {
            mongodb: container.registerValue({
                label: MongoClient.name,
                enhance,
                value: new MongoClient(url, rest),
                onAfterInit: async (client) => {
                    if (eagerConnect) {
                        await client.connect();
                    }
                },
                onBeforeDeInit: async (client) => {
                    await client.close();
                },
            }),
        };
    };
}
