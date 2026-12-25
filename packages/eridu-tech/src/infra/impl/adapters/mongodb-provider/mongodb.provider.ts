import { MongoClient } from "mongodb";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MongoClientOptions } from "mongodb";

/**
 * Settings for {@link mongodbProvider}.
 */
export type MongodbProviderSettings = Partial<MongoClientOptions> & {
    /**
     * Connection string passed to the MongoDB client.
     */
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
 */
export type MongodbExports = {
    /**
     * MongoDB client created for the configured connection string and options.
     *
     * The client connects after container initialization when `eagerConnect` is
     * enabled and closes before deinitialization.
     */
    mongodb: MongoClient;
};

/**
 * Creates a provider factory that registers a MongoDB client.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodb` token.
 */
export function mongodbProvider(
    settings: MongodbProviderSettings,
): ProviderFactory<MongodbExports> {
    const { url, eagerConnect = true, ...rest } = settings;
    return (container) => {
        return {
            mongodb: container.registerValue({
                label: MongoClient.name,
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
