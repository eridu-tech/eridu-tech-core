import type { ICipherDeserializer } from "@/cypher/contracts/cipher-deserializer.contract.js";
import type { ICipherSerializer } from "@/cypher/contracts/cipher-serializer.contract.js";
import type { ICipher } from "@/cypher/contracts/cipher.contract.js";

/**
 * Combines {@link ICipher} encryption and decryption with async serialization
 * and deserialization for convenience.
 *
 * For valid plain data, `await deserialize(await serialize(value))` should
 * equal `value`.
 *
 * The serialized format is always a string or raw bytes.
 */
export type ICipherSerde = ICipher & ICipherSerializer & ICipherDeserializer;
