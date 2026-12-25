import {
    UnableToEncodeCodecError,
    UnableToDecodeCodecError,
} from "@/codec/contracts/_module-exports.js";

import type { ICodec } from "@/codec/contracts/_module-exports.js";

/**
 *
 *
 */
export class Base64CodecAdapter implements ICodec<string, string> {
    encode(decodedValue: string): string {
        try {
            return btoa(decodedValue);
        } catch (error: unknown) {
            throw UnableToEncodeCodecError.create(error);
        }
    }

    decode(encodedValue: string): string {
        try {
            return atob(encodedValue);
        } catch (error: unknown) {
            throw UnableToDecodeCodecError.create(error);
        }
    }
}
