/**
 * @module Infra
 */

import { Db } from "mongodb";

import type { MongoClient } from "mongodb";

import type {
    EnhancerSetting,
    ProviderFactory,
    WithTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link mongodbDbProvider}.
 *
 * The `mongodb` setting is a DI token resolved from the container.
 *
 * @group Implementations
 */
export type MongodbDbProviderSettings = WithTokenDeps<
    {
        /**
         * The MongoDB client used to create the database.
         */
        mongodb: MongoClient;

        /**
         * The name of the database.
         */
        databaseName: string;
    },
    "mongodb"
> &
    EnhancerSetting<Db>;

/**
 * The tokens exposed by {@link mongodbDbProvider}.
 *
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
