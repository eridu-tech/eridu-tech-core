/**
 * @module RedisUtilities
 */

import { Cluster } from "ioredis";

import {
    UnexpectedError,
    containsRedisClusterHashTag,
} from "@/utilities/_module-exports.js";

import type { Redis } from "ioredis";

/**
 * @internal
 */
function escapeRedisChars(value: string): string {
    return value.replace(/[\\*?[\]]/g, (char) => `\\${char}`);
}

/**
 * @internal
 */
function getDatabases(database: Redis | Cluster): Array<Redis> {
    if (database instanceof Cluster) {
        return database.nodes("all");
    }
    return [database];
}

/**
 * @internal
 */
async function removeMatchingKeys(
    database: Redis,
    prefix: string,
): Promise<void> {
    for await (const elements of database.scanStream({
        match: `${escapeRedisChars(prefix)}*`,
    })) {
        if (!Array.isArray(elements)) {
            throw UnexpectedError.create(
                "Redis scan stream yielded a batch that is not an array",
            );
        }
        const strElements = elements.map((element) => {
            if (typeof element !== "string") {
                throw UnexpectedError.create(
                    "Redis scan stream yielded a key that is not a string",
                );
            }
            return element;
        });
        if (strElements.length === 0) {
            continue;
        }

        await database.del(strElements);
    }
}

/**
 * @internal
 */
export async function removeRedisKeysByPrefix(
    database: Redis | Cluster,
    prefix: string,
    useShardingKey = true,
): Promise<void> {
    if (prefix === "") {
        await database.flushdb();
        return;
    }
    for (const node of getDatabases(database)) {
        await removeMatchingKeys(node, prefix);
        // Sharded keys are stored with a leading hash tag, e.g. `{key}`.
        if (
            prefix !== "" &&
            useShardingKey &&
            !containsRedisClusterHashTag(prefix)
        ) {
            await removeMatchingKeys(node, `{${prefix}`);
        }
    }
}
