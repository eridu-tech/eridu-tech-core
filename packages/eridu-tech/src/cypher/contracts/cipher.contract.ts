import type { IDecrypter } from "@/cypher/contracts/decrypter.contract.js";
import type { IEncrypter } from "@/cypher/contracts/encrypter.contract.js";

/**
 * Complete encryption contract combining encryption, decryption, and key
 * access for strings and bytes.
 */
export type ICipher = IEncrypter &
    IDecrypter & {
        /**
         * Returns a copy of the raw encryption key bytes.
         */
        getKey(): Uint8Array;
    };
