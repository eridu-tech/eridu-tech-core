import {
    UnableToEncodeCodecError,
    UnableToDecodeCodecError,
} from "@/codec/contracts/_module-exports.js";

import type { ICodec } from "@/codec/contracts/_module-exports.js";

/**
 *
 *
 */
export class Base64UrlCodecAdapter implements ICodec<string, string> {
    readonly #textEncoder = new TextEncoder();
    readonly #textDecoder = new TextDecoder();

    encode(decodedValue: string): string {
        try {
            const bytes = this.#textEncoder.encode(decodedValue);
            let binary = "";
            for (const byte of bytes) {
                binary += String.fromCharCode(byte);
            }
            return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
        } catch (error: unknown) {
            throw UnableToEncodeCodecError.create(error);
        }
    }

    decode(encodedValue: string): string {
        try {
            const base64 = encodedValue.replaceAll("-", "+").replaceAll("_", "/");
            const paddingLength = (4 - (base64.length % 4)) % 4;
            const binary = atob(base64.padEnd(base64.length + paddingLength, "="));
            const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
            return this.#textDecoder.decode(bytes);
        } catch (error: unknown) {
            throw UnableToDecodeCodecError.create(error);
        }
    }
}
