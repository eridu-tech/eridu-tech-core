import type { RateLimiterStateEnum } from "@/rate-limiter/contracts/_module-exports.js";
import type { ObjectId } from "mongodb";

/**
 * Shape of a rate-limiter document stored in the MongoDB collection.
 */
export type MongodbRateLimiterEntryDocument = {
    /**
     * MongoDB document identifier.
     */
    _id: ObjectId;
    /**
     * Unique identifier for the rate limiter entry.
     */
    key: string;

    /**
     * Stored state of the configured limiter policy.
     */
    data: RateLimiterStateEnum;

    /**
     * Date at which the entry is removed by the TTL index.
     */
    expiration: Date;
};
