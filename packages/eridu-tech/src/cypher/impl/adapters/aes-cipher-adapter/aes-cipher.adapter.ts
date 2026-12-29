import { Base64CodecAdapter } from "@/codec/impl/adapters/base-64-codec-adapter/_module-exports.js";
import { UnableDecryptError, UnableEncryptError } from "@/cypher/contracts/_module-exports.js";

import type { ICipher } from "@/cypher/contracts/_module-exports.js";

/**
 * Settings for {@link AesCipherAdapter}.
 */
export type AesCipherAdapterSettings = {
    /**
     * Encryption key. Accepts a 32 byte string, a `base64:` prefixed key, or a
     * `Uint8Array`.
     */
    key: string | Uint8Array;
};

/**
 * AES-256-CBC cipher adapter that uses the Web Crypto API.
 *
 * Encrypted payloads are base64 encoded JSON objects containing `iv`, `value`,
 * and `mac`. The payload format is suitable for cookie encryption.
 */
export class AesCipherAdapter implements ICipher {
    static readonly #CIPHER_ALGORITHM = "AES-CBC";
    static readonly #KEY_LENGTH = 32;
    static readonly #IV_LENGTH = 16;
    static readonly #BASE64_PATTERN =
        /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u;
    static readonly #MAC_PATTERN = /^[0-9a-f]{64}$/iu;

    readonly #key: Uint8Array<ArrayBuffer>;
    readonly #aesKey: Promise<CryptoKey>;
    readonly #hmacKey: Promise<CryptoKey>;
    readonly #base64 = new Base64CodecAdapter();

    constructor(settings: AesCipherAdapterSettings) {
        this.#key = this.#resolveKey(settings.key);
        this.#aesKey = crypto.subtle.importKey(
            "raw",
            this.#key,
            { name: AesCipherAdapter.#CIPHER_ALGORITHM },
            false,
            ["encrypt", "decrypt"],
        );
        this.#hmacKey = crypto.subtle.importKey(
            "raw",
            this.#key,
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign", "verify"],
        );
    }

    #decodeBase64(value: string): Uint8Array<ArrayBuffer> | null {
        if (
            value.length === 0 ||
            value.length % 4 !== 0 ||
            !AesCipherAdapter.#BASE64_PATTERN.test(value)
        ) {
            return null;
        }
        try {
            const binary = this.#base64.decode(value);
            const bytes = new Uint8Array(binary.length);
            for (let index = 0; index < binary.length; index += 1) {
                bytes[index] = binary.charCodeAt(index);
            }
            return bytes;
        } catch {
            return null;
        }
    }

    #resolveKey(key: string | Uint8Array): Uint8Array<ArrayBuffer> {
        let bytes: Uint8Array<ArrayBuffer>;
        if (typeof key === "string") {
            if (key.startsWith("base64:")) {
                const decoded = this.#decodeBase64(key.slice("base64:".length));
                if (decoded === null) {
                    throw UnableEncryptError.create("Encryption key is not valid base64");
                }
                bytes = decoded;
            } else {
                bytes = new Uint8Array(new TextEncoder().encode(key));
            }
        } else {
            bytes = new Uint8Array(key);
        }

        if (bytes.length !== AesCipherAdapter.#KEY_LENGTH) {
            throw UnableEncryptError.create(
                `Encryption key must be ${String(AesCipherAdapter.#KEY_LENGTH)} bytes`,
            );
        }
        return bytes;
    }

    getKey(): Uint8Array {
        return new Uint8Array(this.#key);
    }

    #encodeBase64(bytes: Uint8Array): string {
        let binary = "";
        for (const byte of bytes) {
            binary += String.fromCharCode(byte);
        }
        return this.#base64.encode(binary);
    }

    async #encrypt(value: Uint8Array<ArrayBuffer>): Promise<string> {
        const iv = crypto.getRandomValues(new Uint8Array(AesCipherAdapter.#IV_LENGTH));
        const encrypted = new Uint8Array(
            await crypto.subtle.encrypt(
                { name: AesCipherAdapter.#CIPHER_ALGORITHM, iv },
                await this.#aesKey,
                value,
            ),
        );

        const ivValue = this.#encodeBase64(iv);
        const valueValue = this.#encodeBase64(encrypted);
        const macBuffer = await crypto.subtle.sign(
            "HMAC",
            await this.#hmacKey,
            new TextEncoder().encode(ivValue + valueValue),
        );
        const mac = Array.from(new Uint8Array(macBuffer))
            .map((byte) => byte.toString(16).padStart(2, "0"))
            .join("");

        const payload = JSON.stringify({
            iv: ivValue,
            value: valueValue,
            mac,
        });
        return this.#encodeBase64(new TextEncoder().encode(payload));
    }

    encrypt(value: string): Promise<string>;
    encrypt(value: Uint8Array): Promise<Uint8Array>;
    async encrypt(value: string | Uint8Array): Promise<string | Uint8Array> {
        try {
            const plaintext =
                typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value);
            const payload = await this.#encrypt(plaintext);
            if (typeof value === "string") {
                return payload;
            }
            return new TextEncoder().encode(payload);
        } catch (cause: unknown) {
            if (cause instanceof UnableEncryptError) {
                throw cause;
            }
            throw UnableEncryptError.create("Unable to encrypt payload", cause);
        }
    }

    async #isValidMac(iv: string, value: string, mac: string): Promise<boolean> {
        if (!AesCipherAdapter.#MAC_PATTERN.test(mac)) {
            return false;
        }
        const signature = new Uint8Array(mac.length / 2);
        for (let index = 0; index < signature.length; index += 1) {
            signature[index] = Number.parseInt(mac.slice(index * 2, index * 2 + 2), 16);
        }
        return crypto.subtle.verify(
            "HMAC",
            await this.#hmacKey,
            signature,
            new TextEncoder().encode(iv + value),
        );
    }

    async #decrypt(payload: string): Promise<Uint8Array> {
        const payloadBuffer = this.#decodeBase64(payload);
        if (payloadBuffer === null) {
            throw UnableDecryptError.create("Unable to decrypt payload");
        }

        let decoded: unknown;
        try {
            decoded = JSON.parse(new TextDecoder().decode(payloadBuffer)) as unknown;
        } catch (cause: unknown) {
            throw UnableDecryptError.create("Unable to decrypt payload", cause);
        }

        if (typeof decoded !== "object" || decoded === null) {
            throw UnableDecryptError.create("Unable to decrypt payload");
        }
        const candidate = decoded as Record<string, unknown>;
        const iv = candidate["iv"];
        const value = candidate["value"];
        const mac = candidate["mac"];
        if (typeof iv !== "string" || typeof value !== "string" || typeof mac !== "string") {
            throw UnableDecryptError.create("Unable to decrypt payload");
        }

        if (!(await this.#isValidMac(iv, value, mac))) {
            throw UnableDecryptError.create("Unable to decrypt payload");
        }

        const ivBuffer = this.#decodeBase64(iv);
        const encrypted = this.#decodeBase64(value);
        if (
            ivBuffer === null ||
            ivBuffer.length !== AesCipherAdapter.#IV_LENGTH ||
            encrypted === null
        ) {
            throw UnableDecryptError.create("Unable to decrypt payload");
        }

        try {
            const decrypted = await crypto.subtle.decrypt(
                { name: AesCipherAdapter.#CIPHER_ALGORITHM, iv: ivBuffer },
                await this.#aesKey,
                encrypted,
            );
            return new Uint8Array(decrypted);
        } catch (cause: unknown) {
            throw UnableDecryptError.create("Unable to decrypt payload", cause);
        }
    }

    decrypt(payload: string): Promise<string>;
    decrypt(payload: Uint8Array): Promise<Uint8Array>;
    async decrypt(payload: string | Uint8Array): Promise<string | Uint8Array> {
        try {
            const payloadString =
                typeof payload === "string" ? payload : new TextDecoder().decode(payload);
            const decrypted = await this.#decrypt(payloadString);
            if (typeof payload === "string") {
                return new TextDecoder().decode(decrypted);
            }
            return new Uint8Array(decrypted);
        } catch (cause: unknown) {
            if (cause instanceof UnableDecryptError) {
                throw cause;
            }
            throw UnableDecryptError.create("Unable to decrypt payload", cause);
        }
    }
}
