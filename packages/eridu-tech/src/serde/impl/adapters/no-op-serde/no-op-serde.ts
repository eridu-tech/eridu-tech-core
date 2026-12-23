/**
 * @module Serde
 */

import type {
    IFlexibleSerde,
    ISerdeTransformer,
    SerializedValueBase,
} from "@/serde/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * A serde implementation that returns values unchanged.
 *
 * Useful for tests or environments where serialization is intentionally disabled.
 *
 * @group Serde
 */
export class NoOpSerde<TSerializedValue> implements IFlexibleSerde<TSerializedValue> {
    serialize<TValue>(value: TValue): TSerializedValue {
        return value as unknown as TSerializedValue;
    }

    deserialize<TValue>(serializedValue: TSerializedValue): TValue {
        return serializedValue as unknown as TValue;
    }

    registerCustom<TCustomDeserialized, TCustomSerialized extends SerializedValueBase>(
        _transformer: ISerdeTransformer<TCustomDeserialized, TCustomSerialized>,
        _prefix?: OneOrMore<string>,
    ): this {
        return this;
    }
}
