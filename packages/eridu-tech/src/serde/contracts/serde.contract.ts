/**
 * @module Serde
 */

import type { IDeserializer } from "@/serde/contracts/deserializer.contract.js";
import type { ISerializer } from "@/serde/contracts/serializer.contract.js";

/**
 * Bidirectional serialization and deserialization for plain data.
 *
 * For valid plain data, `deserialize(serialize(value))` should equal `value`.
 *
 * @typeParam TSerializedValue - The serialized format.
 *
 * IMPORT_PATH: `"eridu-tech/serde/contracts"`
 * @group Contracts
 */
export type ISerde<TSerializedValue = unknown> = ISerializer<TSerializedValue> &
    IDeserializer<TSerializedValue>;
