import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Decrypts encrypted string and byte payloads back to plaintext.
 */
export type IDecrypter = {
    /**
     * Decrypts a string payload and returns the plaintext string.
     *
     * @param payload - The encrypted string payload to decrypt.
     * @returns The decrypted plaintext string.
     * @throws {UnableDecryptError} When the payload is invalid or cannot be authenticated.
     */
    decrypt(payload: string): Promisable<string>;

    /**
     * Decrypts a byte payload and returns the plaintext bytes.
     *
     * @param payload - The encrypted byte payload to decrypt.
     * @returns The decrypted plaintext bytes.
     * @throws {UnableDecryptError} When the payload is invalid or cannot be authenticated.
     */
    decrypt(payload: Uint8Array): Promisable<Uint8Array>;
};
