import { HmacSha256Hasher } from "@/ott/impl/core/ott/hmac-sha256-hasher.js";

import type { IOttCodeGenerator } from "@/ott/contracts/_module-exports.js";

/**
 * Settings for {@link RandomCodeGenerator}.
 */
export type RandomCodeGeneratorSettings = {
    /**
     * Secret key used as the HMAC key when hashing codes.
     * Use the same secret across app instances so codes issued by one instance
     * can be verified by another.
     */
    secret: string;

    /**
     * Number of random bytes in the generated code.
     *
     * @default 256
     */
    byteLength?: number;
};

/**
 * Generates a random code by drawing `byteLength` bytes from a
 * cryptographically secure random number generator and mapping each byte to a
 * character. Hashes codes with HMAC-SHA-256 using Web Crypto and the configured
 * secret.
 */
export class RandomCodeGenerator implements IOttCodeGenerator {
    readonly #byteLength: number;
    readonly #hasher: HmacSha256Hasher;

    constructor(settings: RandomCodeGeneratorSettings) {
        const { secret, byteLength = 256 } = settings;
        this.#byteLength = byteLength;
        this.#hasher = new HmacSha256Hasher(secret);
    }

    generate(): string {
        const bytes = crypto.getRandomValues(new Uint8Array(this.#byteLength));
        let code = "";
        for (const byte of bytes) {
            code += String.fromCharCode(byte);
        }
        return code;
    }

    hash(code: string): Promise<string> {
        return this.#hasher.hash(code);
    }
}
