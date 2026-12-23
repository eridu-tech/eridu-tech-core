/**
 * @module Serde
 */

import SuperJson from "superjson";

import {
    UnableToDeserializeSerdeError,
    UnableToSerializeSerdeError,
} from "@/serde/contracts/_module-exports.js";
import { resolveOneOrMoreStr } from "@/utilities/impl/core/_module-exports.js";

import type {
    IFlexibleSerde,
    ISerdeTransformer,
    SerializedValueBase,
} from "@/serde/contracts/_module-exports.js";

/**
 * Serializes and deserializes values with SuperJSON.
 *
 * Supports standard structured data plus custom transformers for runtime-specific
 * values that need stable serialization across boundaries.
 *
 * @group Serde
 */
export class SuperJsonSerde implements IFlexibleSerde<string> {
    readonly #superJson = new SuperJson();

    serialize<TValue>(value: TValue): string {
        try {
            return this.#superJson.stringify(value);
        } catch (error: unknown) {
            throw UnableToSerializeSerdeError.create(error);
        }
    }

    deserialize<TValue>(serializedValue: string): TValue {
        try {
            return this.#superJson.parse(serializedValue);
        } catch (error: unknown) {
            throw UnableToDeserializeSerdeError.create(error);
        }
    }

    registerCustom<TCustomDeserialized, TCustomSerialized extends SerializedValueBase>(
        transformer: ISerdeTransformer<TCustomDeserialized, TCustomSerialized>,
    ): this {
        const customTransformer: unknown = this.#superJson.customTransformerRegistry.findByName(
            resolveOneOrMoreStr(transformer.name),
        );
        const hasAlreadyCustomTransformer = customTransformer !== undefined;
        if (hasAlreadyCustomTransformer) {
            return this;
        }
        this.#superJson.registerCustom<TCustomDeserialized, TCustomSerialized>(
            {
                isApplicable(value: unknown): value is TCustomDeserialized {
                    return transformer.isApplicable(value);
                },
                serialize(deserializedValue) {
                    return transformer.serialize(deserializedValue);
                },
                deserialize(serializedValue) {
                    return transformer.deserialize(serializedValue);
                },
            },
            resolveOneOrMoreStr(transformer.name),
        );

        return this;
    }
}
