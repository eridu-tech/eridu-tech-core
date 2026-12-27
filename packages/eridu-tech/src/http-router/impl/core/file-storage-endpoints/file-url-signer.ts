import { UnexpectedError } from "@/utilities/impl/core/errors.js";

import type { IFileUrlSigner } from "@/http-router/contracts/_module-exports.js";

export class FileUrlSigner implements IFileUrlSigner {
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
            ["sign", "verify"],
        );
    }

    async signature<TPayload>(payload: TPayload): Promise<string> {
        const serialized = JSON.stringify(payload);

        const signature = await crypto.subtle.sign(
            "HMAC",
            await this.#key,
            new TextEncoder().encode(serialized),
        );

        const hex = Array.from(new Uint8Array(signature))
            .map((byte) => byte.toString(16).padStart(2, "0"))
            .join("");

        return `${encodeURIComponent(serialized)}.${hex}`;
    }

    async verify<TPayload>(signed: string): Promise<TPayload | null> {
        try {
            const separator = signed.lastIndexOf(".");

            if (separator === -1) {
                return null;
            }

            const serialized = decodeURIComponent(signed.slice(0, separator));

            const hex = signed.slice(separator + 1);

            if (!/^[0-9a-f]{64}$/i.test(hex)) {
                return null;
            }

            const hexPairs = hex.match(/.{2}/g);
            if (hexPairs === null) {
                throw UnexpectedError.create("Unable to parse signature");
            }
            const signature = new Uint8Array(hexPairs.map((byte) => parseInt(byte, 16)));

            const valid = await crypto.subtle.verify(
                "HMAC",
                await this.#key,
                signature,
                new TextEncoder().encode(serialized),
            );

            if (!valid) {
                return null;
            }

            return JSON.parse(serialized) as TPayload;
        } catch {
            return null;
        }
    }
}
