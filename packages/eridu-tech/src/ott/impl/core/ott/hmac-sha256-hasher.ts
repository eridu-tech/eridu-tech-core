/**
 * @internal
 */
export class HmacSha256Hasher {
    readonly #key: Promise<CryptoKey>;

    constructor(secret: string) {
        this.#key = crypto.subtle.importKey(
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

    async hash(code: string): Promise<string> {
        const signature = await crypto.subtle.sign(
            "HMAC",
            await this.#key,
            new TextEncoder().encode(code),
        );
        let hash = "";
        for (const byte of new Uint8Array(signature)) {
            hash += byte.toString(16).padStart(2, "0");
        }
        return hash;
    }
}
