import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { UnableDecryptError, UnableEncryptError } from "@/cypher/contracts/_module-exports.js";
import { AesCipherAdapter } from "@/cypher/impl/adapters/aes-cipher-adapter/_module-exports.js";

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

describe("class: AesCipherAdapter", { tags: ["Adapters", "Impl", "Cypher"] }, () => {
    const KEY = "a".repeat(32);
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function encodeBase64(bytes: Uint8Array): string {
        let output = "";
        for (let index = 0; index < bytes.length; index += 3) {
            const first = bytes[index] ?? 0;
            const second = bytes[index + 1] ?? 0;
            const third = bytes[index + 2] ?? 0;
            const triplet = (first << 16) | (second << 8) | third;

            output += BASE64_ALPHABET.charAt((triplet >> 18) & 0x3f);
            output += BASE64_ALPHABET.charAt((triplet >> 12) & 0x3f);
            output +=
                index + 1 < bytes.length ? BASE64_ALPHABET.charAt((triplet >> 6) & 0x3f) : "=";
            output += index + 2 < bytes.length ? BASE64_ALPHABET.charAt(triplet & 0x3f) : "=";
        }
        return output;
    }

    function decodeBase64(value: string): Uint8Array {
        const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
        const output = new Uint8Array((value.length / 4) * 3 - padding);
        let outputIndex = 0;
        for (let index = 0; index < value.length; index += 4) {
            const first = BASE64_ALPHABET.indexOf(value.charAt(index));
            const second = BASE64_ALPHABET.indexOf(value.charAt(index + 1));
            const thirdChar = value.charAt(index + 2);
            const fourthChar = value.charAt(index + 3);
            const third = thirdChar === "=" ? 0 : BASE64_ALPHABET.indexOf(thirdChar);
            const fourth = fourthChar === "=" ? 0 : BASE64_ALPHABET.indexOf(fourthChar);
            const triplet = (first << 18) | (second << 12) | (third << 6) | fourth;
            output[outputIndex++] = (triplet >> 16) & 0xff;
            if (outputIndex < output.length) {
                output[outputIndex++] = (triplet >> 8) & 0xff;
            }
            if (outputIndex < output.length) {
                output[outputIndex++] = triplet & 0xff;
            }
        }
        return output;
    }

    function parsePayload(encrypted: string): { iv: string; value: string; mac: string } {
        return JSON.parse(decoder.decode(decodeBase64(encrypted))) as {
            iv: string;
            value: string;
            mac: string;
        };
    }

    function bytesToHex(bytes: Uint8Array): string {
        return Array.from(bytes)
            .map((byte) => byte.toString(16).padStart(2, "0"))
            .join("");
    }

    test("Should encrypt and decrypt a string", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const encrypted = await cipher.encrypt("hello world");

        expect(encrypted).not.toBe("hello world");
        expect(await cipher.decrypt(encrypted)).toBe("hello world");
    });

    test("Should encrypt and decrypt unicode values", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const value = "hello مرحبا 🚀";

        expect(await cipher.decrypt(await cipher.encrypt(value))).toBe(value);
    });

    test("Should encrypt and decrypt byte values", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const value = new Uint8Array([0, 1, 2, 127, 128, 254, 255]);
        const encrypted = await cipher.encrypt(value);

        expect(encrypted).toBeInstanceOf(Uint8Array);
        expect(await cipher.decrypt(encrypted)).toEqual(value);
    });

    test("Should produce different payloads for the same value", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });

        expect(await cipher.encrypt("same value")).not.toBe(await cipher.encrypt("same value"));
    });

    test("Should produce AES-256-CBC payloads with a valid MAC", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const encrypted = await cipher.encrypt("hello");
        const payload = parsePayload(encrypted);

        expect(decodeBase64(payload.iv)).toHaveLength(16);
        expect(decodeBase64(payload.value)).not.toHaveLength(0);

        const hmacKey = await crypto.subtle.importKey(
            "raw",
            encoder.encode(KEY),
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"],
        );
        const expectedMac = new Uint8Array(
            await crypto.subtle.sign("HMAC", hmacKey, encoder.encode(payload.iv + payload.value)),
        );
        expect(payload.mac).toBe(bytesToHex(expectedMac));
    });

    test("Should accept a base64 prefixed key", async () => {
        const cipher = new AesCipherAdapter({
            key: `base64:${encodeBase64(encoder.encode(KEY))}`,
        });

        expect(await cipher.decrypt(await cipher.encrypt("hello"))).toBe("hello");
    });

    test("Should accept a Uint8Array key", async () => {
        const cipher = new AesCipherAdapter({
            key: encoder.encode(KEY),
        });

        expect(await cipher.decrypt(await cipher.encrypt("hello"))).toBe("hello");
    });

    test("Should return a copy of the key bytes", () => {
        const keyBytes = encoder.encode(KEY);
        const cipher = new AesCipherAdapter({ key: keyBytes });
        const result = cipher.getKey();

        expect(result).toEqual(keyBytes);
        expect(result).not.toBe(keyBytes);
        result[0] = 0;
        expect(cipher.getKey()).toEqual(keyBytes);
    });

    test("Should throw UnableEncryptError for an invalid key", () => {
        expect(() => new AesCipherAdapter({ key: "short" })).toThrow(UnableEncryptError);
    });

    test("Should throw UnableDecryptError for an invalid payload", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });

        await expect(cipher.decrypt("not-base64")).rejects.toThrow(UnableDecryptError);
        await expect(cipher.decrypt(encodeBase64(encoder.encode("not-json")))).rejects.toThrow(
            UnableDecryptError,
        );
    });

    test("Should throw UnableDecryptError when the payload MAC is tampered", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const encrypted = await cipher.encrypt("hello");
        const payload = parsePayload(encrypted);
        payload.mac = "0".repeat(64);
        const tampered = encodeBase64(encoder.encode(JSON.stringify(payload)));

        await expect(cipher.decrypt(tampered)).rejects.toThrow(UnableDecryptError);
    });

    test("Should throw UnableDecryptError when the payload value is tampered", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const encrypted = await cipher.encrypt("hello");
        const payload = parsePayload(encrypted);
        const valueBytes = decodeBase64(payload.value);
        valueBytes[0] = (valueBytes[0] ?? 0) ^ 1;
        payload.value = encodeBase64(valueBytes);
        const tampered = encodeBase64(encoder.encode(JSON.stringify(payload)));

        await expect(cipher.decrypt(tampered)).rejects.toThrow(UnableDecryptError);
    });

    test("Should throw UnableDecryptError when decrypting with a different key", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const otherCipher = new AesCipherAdapter({ key: "b".repeat(32) });

        await expect(otherCipher.decrypt(await cipher.encrypt("hello"))).rejects.toThrow(
            UnableDecryptError,
        );
    });

    test("Should wrap unexpected encrypt errors with UnableEncryptError", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const cause = new Error("Unexpected encryption failure");
        vi.spyOn(crypto.subtle, "encrypt").mockRejectedValueOnce(cause);

        await expect(cipher.encrypt("hello")).rejects.toMatchObject({
            name: UnableEncryptError.name,
            cause,
        });
    });

    test("Should wrap unexpected decrypt errors with UnableDecryptError", async () => {
        const cipher = new AesCipherAdapter({ key: KEY });
        const encrypted = await cipher.encrypt("hello");
        const cause = new Error("Unexpected decryption failure");
        vi.spyOn(crypto.subtle, "verify").mockRejectedValueOnce(cause);

        await expect(cipher.decrypt(encrypted)).rejects.toMatchObject({
            name: UnableDecryptError.name,
            cause,
        });
    });
});
