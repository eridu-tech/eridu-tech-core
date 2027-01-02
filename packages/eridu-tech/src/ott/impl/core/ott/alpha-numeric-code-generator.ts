import { HmacSha256Hasher } from "@/ott/impl/core/ott/hmac-sha256-hasher.js";

import type { IOttCodeGenerator } from "@/ott/contracts/_module-exports.js";

/**
 * Settings for {@link AlphaNumericCodeGenerator}.
 */
export type AlphaNumericCodeGeneratorSettings = {
    /**
     * Secret key used as the HMAC key when hashing codes.
     * Use the same secret across app instances so codes issued by one instance
     * can be verified by another.
     */
    secret: string;

    /**
     * Number of characters in generated codes.
     *
     * @default 10
     */
    characterLength?: number;
};

/**
 * Generates random alphanumeric codes using the characters `A-Z`, `a-z` and
 * `0-9`. Hashes them with HMAC-SHA-256 using Web Crypto and the configured
 * secret.
 */
export class AlphaNumericCodeGenerator implements IOttCodeGenerator {
    static readonly #ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    static readonly #UNIFORM_UINT32_LIMIT = 4_294_967_292;

    readonly #characterLength: number;
    readonly #hasher: HmacSha256Hasher;

    constructor(settings: AlphaNumericCodeGeneratorSettings) {
        const { secret, characterLength = 10 } = settings;
        this.#characterLength = characterLength;
        this.#hasher = new HmacSha256Hasher(secret);
    }

    generate(): string {
        let code = "";
        while (code.length < this.#characterLength) {
            const [value] = crypto.getRandomValues(new Uint32Array(1));
            if (value === undefined || value >= AlphaNumericCodeGenerator.#UNIFORM_UINT32_LIMIT) {
                continue;
            }
            code += AlphaNumericCodeGenerator.#ALPHABET.charAt(
                value % AlphaNumericCodeGenerator.#ALPHABET.length,
            );
        }
        return code;
    }

    hash(code: string): Promise<string> {
        return this.#hasher.hash(code);
    }
}
