import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Encrypts plaintext strings and bytes into encrypted payloads.
 */
export type IEncrypter = {
    /**
     * Encrypts a string and returns an encrypted string payload.
     *
     * @param value - The plaintext string to encrypt.
     * @returns The encrypted string payload.
     * @throws {UnableEncryptError} When the payload cannot be encrypted.
     */
    encrypt(value: string): Promisable<string>;

    /**
     * Encrypts bytes and returns an encrypted byte payload.
     *
     * @param value - The plaintext bytes to encrypt.
     * @returns The encrypted byte payload.
     * @throws {UnableEncryptError} When the payload cannot be encrypted.
     */
    encrypt(value: Uint8Array): Promisable<Uint8Array>;
};
