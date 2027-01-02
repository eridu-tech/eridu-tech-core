import { HmacSha256Hasher } from "@/ott/impl/core/ott/hmac-sha256-hasher.js";

/**
 * Settings for {@link RandomTokenGenerator}.
 */
export type RandomTokenGeneratorSettings = {
    /**
     * Secret key used as the HMAC key when hashing tokens.
     * Use the same secret across app instances so tokens issued by one instance
     * can be verified by another.
     */
    secret: string;

    /**
     * Number of random bytes in the generated token.
     *
     * @default 256
     */
    byteLength?: number;
};

/**
 * Generates a random token by drawing `byteLength` bytes from a
 * cryptographically secure random number generator. Hashes tokens with
 * HMAC-SHA-256 using Web Crypto and the configured secret.
 */
export class RandomTokenGenerator {
    readonly #byteLength: number;
    readonly #hasher: HmacSha256Hasher;

    constructor(settings: RandomTokenGeneratorSettings) {
        const { secret, byteLength = 256 } = settings;
        this.#byteLength = byteLength;
        this.#hasher = new HmacSha256Hasher(secret);
    }

    generate(): Uint8Array {
        return crypto.getRandomValues(new Uint8Array(this.#byteLength));
    }

    hash(code: string): Promise<string> {
        return this.#hasher.hash(code);
    }
}
