import { Db } from "mongodb";

import type { DiToken, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { MongoClient } from "mongodb";

/**
 * Settings for {@link mongodbDbProvider}.
 *
 * The `mongodb` setting is a DI token resolved from the container.
 */
export type MongodbDbProviderSettings = {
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
 */
export type MongodbDbExports = {
    /**
     * MongoDB database resolved from the injected client for the configured database name.
     */
    mongodbDb: Db;
};

/**
 * Creates a provider factory that registers a MongoDB database.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `mongodbDb` token.
 */
export function mongodbDbProvider(
    settings: MongodbDbProviderSettings,
): ProviderFactory<MongodbDbExports> {
    const { mongodb, databaseName } = settings;
    return (container) => {
        return {
            mongodbDb: container.registerFactory({
                label: Db.name,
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
