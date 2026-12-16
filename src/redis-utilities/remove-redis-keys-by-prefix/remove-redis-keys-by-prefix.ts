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
 * Returns the writable databases. On a cluster, only masters are returned
 * because replicas are read-only.
 *
 * @internal
 */
function getDatabases(database: Redis | Cluster): Array<Redis> {
    if (database instanceof Cluster) {
        return database.nodes("master");
    }
    return [database];
}

/**
 * Deletes keys from a single Redis node using one DEL command per key.
 *
 * Cluster nodes reject multi-key DEL across slots, so a pipeline is used to
 * keep round trips low without sending a multi-key command.
 *
 * Time: O(M), where M is the number of keys.
 *
 * @internal
 */
async function deleteKeys(database: Redis, keys: Array<string>): Promise<void> {
    const pipeline = database.pipeline();
    for (const key of keys) {
        pipeline.del(key);
    }
    const results = await pipeline.exec();
    if (results === null) {
        throw UnexpectedError.create(
            "Redis delete pipeline returned no results",
        );
    }

    // Pipeline errors are returned per command instead of rejecting.
    for (const [error] of results) {
        if (error) {
            throw error;
        }
    }
}

/**
 * Validates a scan batch and returns its keys.
 *
 * @internal
 */
function toScanKeys(batch: unknown): Array<string> {
    if (!Array.isArray(batch)) {
        throw UnexpectedError.create(
            "Redis scan stream yielded a batch that is not an array",
        );
    }
    return batch.map((element) => {
        if (typeof element !== "string") {
            throw UnexpectedError.create(
                "Redis scan stream yielded a key that is not a string",
            );
        }
        return element;
    });
}

/**
 * Deletes keys matching `prefix` from a single Redis node.
 *
 * Time: O(S + M), where S is the number of scanned keys and M is the number of
 * matched keys.
 *
 * @internal
 */
async function removeMatchingKeys(
    database: Redis,
    prefix: string,
): Promise<void> {
    // Escape glob characters in the literal prefix.
    for await (const elements of database.scanStream({
        match: `${escapeRedisChars(prefix)}*`,
    })) {
        const keys = toScanKeys(elements);
        if (keys.length === 0) {
            continue;
        }

        await deleteKeys(database, keys);
    }
}

/**
 * Removes all keys matching `prefix` from a Redis database or cluster.
 *
 * When `useShardingKey` is true and `prefix` has no hash tag, wrapped keys
 * (`{key}`) are matched by scanning `{prefix*`. If `prefix` already contains a
 * hash tag, keys are stored unwrapped and only `prefix*` is scanned.
 *
 * Time: O(K + S + M), where K is the keys removed by a full flush, S is the
 * scanned keys, and M is the matched keys.
 *
 * @internal
 */
export async function removeRedisKeysByPrefix(
    database: Redis | Cluster,
    prefix: string,
    useShardingKey = true,
): Promise<void> {
    if (prefix === "") {
        for (const node of getDatabases(database)) {
            await node.flushdb();
        }
        return;
    }
    for (const node of getDatabases(database)) {
        await removeMatchingKeys(node, prefix);
        // Tagless sharded keys are stored as `{key}`; a prefix with a hash tag
        // is never wrapped again.
        if (useShardingKey && !containsRedisClusterHashTag(prefix)) {
            await removeMatchingKeys(node, `{${prefix}`);
        }
    }
}
