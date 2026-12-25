import type { ObjectId } from "mongodb";
import type { CircuitBreakerStateEnum } from "@/circuit-breaker/contracts/_module-exports.js";

/**
 * Stored circuit breaker document.
 */
export type MongodbCircuitBreakerEntryDocument = {
    /**
     * The MongoDB document identifier assigned by the driver when an entry is inserted.
     */
    _id?: ObjectId;

    /**
     * Unique identifier of the circuit breaker instance.
     */
    key: string;

    /**
     * Serialized `CircuitBreakerStateEnum`.
     */
    data: CircuitBreakerStateEnum;

    /**
     * Internal bookkeeping: the state the stored entry had before the last
     * `updateState` call, so a single database call can report the transition.
     */
    lastTransitionFrom?: CircuitBreakerStateEnum["state"]["type"];
};
