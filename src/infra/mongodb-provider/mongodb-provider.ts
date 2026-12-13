import { MongoClient } from "mongodb";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type { MongoClientOptions } from "mongodb";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

export type MongodbProviderSettings = Partial<MongoClientOptions> & {
    url: string;

    /**
     * Whether to connect right after the container is initialized.
     *
     * @default true
     */
    eagerConnect?: boolean;
};

export function mongodbProvider(
    settings: MongodbProviderSettings,
): ProviderFactory<{ mongodb: MongoClient }> {
    const { url, eagerConnect = true, ...rest } = settings;
    return defineProviderFactory((container) => {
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
    });
}
