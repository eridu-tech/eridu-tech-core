import type { ICipher, ICipherSerde } from "@/cipher/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";

/**
 * Settings used to construct a {@link CipherSerde}.
 *
 * @typeParam TSerialized - The serialized format, either a string or raw bytes.
 */
export type CipherSerdeSettings<TSerialized extends string | Uint8Array = string | Uint8Array> = {
    /**
     * Cipher used to encrypt serialized values and decrypt them back.
     */
    cipher: ICipher;

    /**
     * Serde used to serialize values before encryption and deserialize them
     * after decryption.
     */
    serde: ISerde<TSerialized>;
};

/**
 * {@link ICipherSerde} that combines a cipher with a serde.
 *
 * `serialize` serializes the value with `serde` and then encrypts the result
 * with `cipher`. `deserialize` decrypts the payload with `cipher` and then
 * deserializes it with `serde`.
 *
 * @typeParam TSerialized - The serialized format, either a string or raw bytes.
 */
export class CipherSerde<
    TSerialized extends string | Uint8Array = string | Uint8Array,
> implements ICipherSerde<TSerialized> {
    readonly #cipher: ICipher;
    readonly #serde: ISerde<TSerialized>;

    constructor(settings: CipherSerdeSettings<TSerialized>) {
        this.#cipher = settings.cipher;
        this.#serde = settings.serde;
    }

    serialize<TValue>(value: TValue): Promise<TSerialized> {
        const serializedValue = this.#serde.serialize(value);
        if (typeof serializedValue === "string") {
            return Promise.resolve(this.#cipher.encrypt(serializedValue)) as Promise<TSerialized>;
        }
        return Promise.resolve(this.#cipher.encrypt(serializedValue)) as Promise<TSerialized>;
    }

    deserialize<TValue>(serializedValue: TSerialized): Promise<TValue> {
        const decryptedValue =
            typeof serializedValue === "string"
                ? Promise.resolve(this.#cipher.decrypt(serializedValue))
                : Promise.resolve(this.#cipher.decrypt(serializedValue));
        return decryptedValue.then((value) =>
            this.#serde.deserialize<TValue>(value as TSerialized),
        );
    }
}
