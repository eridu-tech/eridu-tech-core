/**
 * @module Infra
 */

import { Db } from "mongodb";

import type { MongoClient } from "mongodb";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbDbProvider}.
 *
 * The `mongodb` setting is a DI token resolved from the container.
 *
 * IMPORT_PATH: `"eridu-tech/infra/mongodb-db-provider"`
 * @group Implementations
 */
export type MongodbDbProviderSettings = EnhancerSetting<Db> & {
    /**
     * The MongoDB client used to create the database.
     */
    mongodb: DiToken<MongoClient>;

    /**
     * The name of the database.
     */
    databaseName: string;
};

/**
 * The tokens exposed by {@link mongodbDbProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/mongodb-db-provider"`
 * @group Implementations
 */
export type MongodbDbExports = {
    mongodbDb: Db;
};

/**
 * Creates a provider factory that registers a MongoDB database.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbDb` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/mongodb-db-provider"`
 * @group Implementations
 */
export function mongodbDbProvider(
    settings: MongodbDbProviderSettings,
): ProviderFactory<MongodbDbExports> {
    const { mongodb, databaseName, enhance } = settings;
    return (container) => {
        return {
            mongodbDb: container.registerFactory({
                label: Db.name,
                enhance,
                deps: {
                    mongodb,
                },
                factory: (deps) => {
                    return deps.mongodb.db(databaseName);
                },
            }),
        };
    };
}
