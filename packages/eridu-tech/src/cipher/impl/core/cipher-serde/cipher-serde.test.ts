import { describe, expect, test } from "vite-plus/test";

import { AesCipherAdapter } from "@/cipher/impl/adapters/aes-cipher-adapter/_module-exports.js";
import { CipherSerde } from "@/cipher/impl/core/cipher-serde/_module.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/_module-exports.js";

import type { ISerde } from "@/serde/contracts/_module-exports.js";

const CIPHER_KEY = "0123456789abcdef0123456789abcdef";

describe("class: CipherSerde", { tags: ["Core", "Impl", "Cipher"] }, () => {
    test("Should encrypt serialized values and decrypt them back", async () => {
        const cipher = new AesCipherAdapter({ key: CIPHER_KEY });
        const serde = new SuperJsonSerdeAdapter();
        const cipherSerde = new CipherSerde({ cipher, serde });
        const value = { name: "Ada", at: new Date("2026-01-01T00:00:00.000Z") };

        const serialized = await cipherSerde.serialize(value);

        expect(typeof serialized).toBe("string");
        if (typeof serialized !== "string") {
            throw new Error("Expected an encrypted string");
        }
        expect(serialized).not.toContain("Ada");
        expect(await cipher.decrypt(serialized)).toBe(serde.serialize(value));
        await expect(cipherSerde.deserialize(serialized)).resolves.toStrictEqual(value);
    });

    test("Should support serdes that serialize to bytes", async () => {
        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        const serde: ISerde<Uint8Array> = {
            serialize<TValue>(value: TValue): Uint8Array {
                return encoder.encode(JSON.stringify(value));
            },
            deserialize<TValue>(serializedValue: Uint8Array): TValue {
                return JSON.parse(decoder.decode(serializedValue)) as TValue;
            },
        };
        const cipherSerde = new CipherSerde<Uint8Array>({
            cipher: new AesCipherAdapter({ key: CIPHER_KEY }),
            serde,
        });
        const value = { name: "Ada" };

        const serialized = await cipherSerde.serialize(value);

        expect(serialized).toBeInstanceOf(Uint8Array);
        await expect(cipherSerde.deserialize(serialized)).resolves.toStrictEqual(value);
    });
});
