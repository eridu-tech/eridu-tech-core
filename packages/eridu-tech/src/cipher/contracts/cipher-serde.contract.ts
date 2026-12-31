import type { ICipherDeserializer } from "@/cipher/contracts/cipher-deserializer.contract.js";
import type { ICipherSerializer } from "@/cipher/contracts/cipher-serializer.contract.js";

/**
 * Combines serialization and deserialization with encryption for convenience.
 *
 * For valid plain data, `await deserialize(await serialize(value))` should
 * equal `value`.
 *
 * The serialized format is always a string or raw bytes.
 *
 * @typeParam TSerialized - The serialized format, either a string or raw bytes.
 */
export type ICipherSerde<TSerialized extends string | Uint8Array = string | Uint8Array> =
    ICipherSerializer<TSerialized> & ICipherDeserializer<TSerialized>;
