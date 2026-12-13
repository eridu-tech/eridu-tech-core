import { Kysely, PostgresDialect } from "kysely";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type { KyselyConfig, PostgresDialectConfig } from "kysely";
import type { Pool } from "pg";

import type {
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

export type PostgresKysleyProviderSettings = Omit<KyselyConfig, "dialect"> & {
    postgres: Pool;

    /**
     * Settings passed to the dialect, excluding the pool itself.
     */
    dialectSettings?: Omit<PostgresDialectConfig, "pool">;
};

export function postgresKysleyProvider<TDatabase = unknown>(
    settings: WithTokenDeps<PostgresKysleyProviderSettings, "postgres">,
): ProviderFactory<{ postgresKysley: Kysely<TDatabase> }> {
    const { postgres, dialectSettings, ...rest } = settings;
    return defineProviderFactory((container) => {
        return {
            postgresKysley: container.registerFactory({
                label: Kysely.name,
                deps: {
                    postgres,
                },
                factory: (deps) => {
                    return new Kysely<TDatabase>({
                        dialect: new PostgresDialect({
                            pool: deps.postgres,
                            ...dialectSettings,
                        }),
                        ...rest,
                    });
                },
            }),
        };
    });
}
