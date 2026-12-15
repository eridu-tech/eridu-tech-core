/**
 * @module Serde
 */

import type { ISerde } from "@/serde/contracts/serde.contract.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Base shape for versioned serialized values.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export type SerializedValueBase = {
    /**
     * The serialization format version.
     */
    version: string | number;
};

/**
 * Custom serializer and deserializer for a specific type.
 *
 * @typeParam TDeserializedValue - The runtime value type.
 * @typeParam TSerializedValue - The serialized representation type.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export type ISerdeTransformer<
    TDeserializedValue,
    TSerializedValue extends SerializedValueBase,
> = {
    /**
     * Name(s) identifying this transformer.
     */
    name: OneOrMore<string>;

    /**
     * Checks whether a value should use this transformer.
     *
     * @param value - The value to check.
     * @returns Whether the transformer applies to the value.
     */
    isApplicable(value: unknown): value is TDeserializedValue;

    /**
     * Converts a serialized value back to its runtime type.
     */
    deserialize(serializedValue: TSerializedValue): TDeserializedValue;

    /**
     * Converts a runtime value to its serialized representation.
     */
    serialize(deserializedValue: TDeserializedValue): TSerializedValue;
};

/**
 * Registers custom serde transformers.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export interface ISerdeRegister {
    /**
     * Registers a custom transformer with an optional name prefix.
     *
     * @typeParam TCustomDeserialized - The runtime value type.
     * @typeParam TCustomSerialized - The serialized representation type.
     * @param transformer - The transformer to register.
     * @param prefix - Optional name prefix(es) for the transformer.
     * @returns This instance for chaining.
     */
    registerCustom<
        TCustomDeserialized,
        TCustomSerialized extends SerializedValueBase,
    >(
        transformer: ISerdeTransformer<TCustomDeserialized, TCustomSerialized>,
        prefix?: OneOrMore<string>,
    ): this;
}

/**
 * An {@link ISerde} that also supports registering custom transformers.
 *
 * @typeParam TSerializedValue - The serialized format.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export type IFlexibleSerde<TSerializedValue = unknown> =
    ISerde<TSerializedValue> & ISerdeRegister;
