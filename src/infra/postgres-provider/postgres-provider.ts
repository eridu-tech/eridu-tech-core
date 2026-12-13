import { Pool } from "pg";

import { defineProviderFactory } from "@/di/contracts/_module-exports.js";

import type { PoolConfig } from "pg";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";

export function postgresProvider(
    settings: PoolConfig,
): ProviderFactory<{ postgres: Pool }> {
    return defineProviderFactory((container) => {
        return {
            postgres: container.registerValue({
                label: Pool.name,
                value: new Pool(settings),
                onBeforeDeInit: async (database) => {
                    await database.end();
                },
            }),
        };
    });
}
