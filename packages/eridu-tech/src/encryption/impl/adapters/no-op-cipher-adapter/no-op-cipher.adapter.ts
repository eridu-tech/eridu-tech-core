import type { ICipher } from "@/encryption/contracts/_module-exports.js";

/**
 * Cipher adapter that returns values unchanged.
 *
 * Useful for tests or environments where encryption is intentionally disabled.
 */
export class NoOpCipherAdapter implements ICipher {
    encrypt(value: string): string;
    encrypt(value: Uint8Array): Uint8Array;
    encrypt(value: string | Uint8Array): string | Uint8Array {
        return value;
    }

    decrypt(payload: string): string;
    decrypt(payload: Uint8Array): Uint8Array;
    decrypt(payload: string | Uint8Array): string | Uint8Array {
        return payload;
    }

    getKey(): Uint8Array {
        return new Uint8Array();
    }
}
