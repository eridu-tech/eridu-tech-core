import { Client } from "pg";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { ClientConfig } from "pg";

/**
 * The tokens exposed by {@link postgresClientProvider}.
 */
export type PostgresClientExports = {
    /**
     * PostgreSQL client created with the provided settings.
     *
     * The client connects after container initialization and ends before deinitialization.
     */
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
 */
export function postgresClientProvider(
    settings: ClientConfig,
): ProviderFactory<PostgresClientExports> {
    return (container) => {
        return {
            postgresClient: container.registerValue({
                label: Client.name,
                value: new Client(settings),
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
