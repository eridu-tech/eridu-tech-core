/**
 * @module Infra
 */

import { Client } from "pg";

import type { ClientConfig } from "pg";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link postgresClientProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-client-provider"`
 * @group Implementations
 */
export type PostgresClientProviderSettings = ClientConfig &
    EnhancerSetting<Client>;

/**
 * The tokens exposed by {@link postgresClientProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-client-provider"`
 * @group Implementations
 */
export type PostgresClientExports = {
    postgresClient: Client;
};

/**
 * Creates a provider factory that registers a single PostgreSQL `Client`.
 *
 * The client connects after the container is initialized and ends before it is
 * deinitialized.
 *
 * @param settings - The PostgreSQL client settings.
 * @returns A provider factory exposing the `postgresClient` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/postgres-client-provider"`
 * @group Implementations
 */
export function postgresClientProvider(
    settings: PostgresClientProviderSettings,
): ProviderFactory<PostgresClientExports> {
    const { enhance, ...clientSettings } = settings;
    return (container) => {
        return {
            postgresClient: container.registerValue({
                label: Client.name,
                enhance,
                value: new Client(clientSettings),
                onAfterInit: async (client) => {
                    await client.connect();
                },
                onBeforeDeInit: async (client) => {
                    await client.end();
                },
            }),
        };
    };
}
