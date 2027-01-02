import type { IOtpCodeGenerator } from "@/otp/contracts/_module-exports.js";

/**
 * Settings for {@link OtpCodeGenerator}.
 */
export type OtpCodeGeneratorSettings = {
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
export class OtpCodeGenerator implements IOtpCodeGenerator {
    static readonly #UNIFORM_UINT32_LIMIT = 4_294_967_290;

    readonly #codeLength: number;
    readonly #hmacKey: Promise<CryptoKey>;

    constructor(settings: OtpCodeGeneratorSettings) {
        const { secret, codeLength = 6 } = settings;
        this.#codeLength = codeLength;
        this.#hmacKey = crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode(secret),
            {
                name: "HMAC",
                hash: "SHA-256",
            },
            false,
            ["sign"],
        );
    }

    generate(): string {
        let code = "";
        while (code.length < this.#codeLength) {
            const [value] = crypto.getRandomValues(new Uint32Array(1));
            if (value === undefined || value >= OtpCodeGenerator.#UNIFORM_UINT32_LIMIT) {
                continue;
            }
            code += String(value % 10);
        }
        return code;
    }

    async hash(code: string): Promise<string> {
        const signature = await crypto.subtle.sign(
            "HMAC",
            await this.#hmacKey,
            new TextEncoder().encode(code),
        );
        let hash = "";
        for (const byte of new Uint8Array(signature)) {
            hash += byte.toString(16).padStart(2, "0");
        }
        return hash;
    }
}
