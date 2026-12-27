import type { Promisable } from "@/utilities/contracts/promisable.type.js";

/**
 * Contract for signing and verifying signed URL payloads.
 */
export interface IFileUrlSigner {
    /**
     * Creates a signature for the given payload.
     *
     * @typeParam TPayload - The payload type that is signed
     * @param payload - The payload to sign
     * @returns The generated signature
     */
    signature<TPayload>(payload: TPayload): Promisable<string>;

    /**
     * Verifies a signature and returns the payload it represents.
     *
     * @typeParam TPayload - The payload type recovered from the signature
     * @param signature - The signature to verify
     * @returns The verified payload or `null` when the signature is invalid
     */
    verify<TPayload>(signature: string): Promisable<TPayload | null>;
}
