/**
 * @module CircuitBreaker
 */

import {
    CIRCUIT_BREAKER_CLASS_TAG,
    CircuitBreaker,
} from "@/circuit-breaker/impl/core/circuit-breaker-factory/circuit-breaker.js";
import { isInternalSerdeIdentifiable } from "@/utilities/impl/core/_module-exports.js";

import type {
    CircuitBreakerTrigger,
    ICircuitBreaker,
    ICircuitBreakerAdapter,
} from "@/circuit-breaker/contracts/_module-exports.js";
import type { ISerializedCircuitBreaker } from "@/circuit-breaker/impl/core/circuit-breaker-factory/circuit-breaker.js";
import type { ISerdeTransformer } from "@/serde/contracts/_module-exports.js";
import type { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import type { WaitUntil } from "@/utilities/contracts/_module-exports.js";
import type { ErrorPolicy, OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * @internal
 */
export type CircuitBreakerSerdeTransformerSettings = {
    adapter: ICircuitBreakerAdapter;
    slowCallTime: TimeSpan;
    errorPolicy: ErrorPolicy;
    trigger: CircuitBreakerTrigger;
    serializationId: string;
    enableAsyncTracking: boolean;
    waitUntil: WaitUntil;
};

/**
 * @internal
 */
export class CircuitBreakerSerdeTransformer implements ISerdeTransformer<
    ICircuitBreaker,
    ISerializedCircuitBreaker
> {
    readonly #adapter: ICircuitBreakerAdapter;
    readonly #slowCallTime: TimeSpan;
    readonly #errorPolicy: ErrorPolicy;
    readonly #trigger: CircuitBreakerTrigger;
    readonly #serializationId: string;
    readonly #enableAsyncTracking: boolean;
    readonly #waitUntil: WaitUntil;

    constructor(settings: CircuitBreakerSerdeTransformerSettings) {
        const {
            adapter,
            slowCallTime,
            errorPolicy,
            trigger,
            serializationId,
            enableAsyncTracking,
            waitUntil,
        } = settings;

        this.#waitUntil = waitUntil;
        this.#enableAsyncTracking = enableAsyncTracking;
        this.#adapter = adapter;
        this.#slowCallTime = slowCallTime;
        this.#errorPolicy = errorPolicy;
        this.#trigger = trigger;
        this.#serializationId = serializationId;
    }

    get name(): OneOrMore<string> {
        return ["circuitBreaker", this.#serializationId];
    }

    isApplicable(value: unknown): value is ICircuitBreaker {
        return (
            isInternalSerdeIdentifiable(value) &&
            value.internalClassTag() === CIRCUIT_BREAKER_CLASS_TAG &&
            value.internalSerializationId() === this.#serializationId
        );
    }

    deserialize(serializedValue: ISerializedCircuitBreaker): ICircuitBreaker {
        const { key } = serializedValue;

        return new CircuitBreaker({
            waitUntil: this.#waitUntil,
            enableAsyncTracking: this.#enableAsyncTracking,
            adapter: this.#adapter,
            key,
            slowCallTime: this.#slowCallTime,
            errorPolicy: this.#errorPolicy,
            trigger: this.#trigger,
            serializationId: this.#serializationId,
        });
    }

    serialize(deserializedValue: ICircuitBreaker): ISerializedCircuitBreaker {
        return CircuitBreaker.internalSerialize(deserializedValue);
    }
}
