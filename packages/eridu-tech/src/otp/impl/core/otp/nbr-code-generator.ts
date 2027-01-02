import { HmacSha256Hasher } from "@/otp/impl/core/otp/hmac-sha256-hasher.js";

import type { IOtpCodeGenerator } from "@/otp/contracts/_module-exports.js";

/**
 * Settings for {@link NbrCodeGenerator}.
 */
export type NbrCodeGeneratorSettings = {
    /**
     * Secret key used as the HMAC key when hashing codes.
     * Use the same secret across app instances so codes issued by one instance
     * can be verified by another.
     */
    secret: string;

    /**
     * Number of digits in generated codes.
     *
     * @default 6
     */
    codeLength?: number;
};

/**
 * Generates random numeric codes and hashes them with HMAC-SHA-256 using Web
 * Crypto and the configured secret.
 */
export class NbrCodeGenerator implements IOtpCodeGenerator {
    static readonly #UNIFORM_UINT32_LIMIT = 4_294_967_290;

    readonly #codeLength: number;
    readonly #hasher: HmacSha256Hasher;

    constructor(settings: NbrCodeGeneratorSettings) {
        const { secret, codeLength = 6 } = settings;
        this.#codeLength = codeLength;
        this.#hasher = new HmacSha256Hasher(secret);
    }

    generate(): string {
        let code = "";
        while (code.length < this.#codeLength) {
            const [value] = crypto.getRandomValues(new Uint32Array(1));
            if (value === undefined || value >= NbrCodeGenerator.#UNIFORM_UINT32_LIMIT) {
                continue;
            }
            code += String(value % 10);
        }
        return code;
    }

    hash(code: string): Promise<string> {
        return this.#hasher.hash(code);
    }
}
