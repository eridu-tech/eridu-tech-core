import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Contract for generating and hashing one-time password codes.
 */
export type IOttCodeGenerator = {
    /**
     * Generates a plain code to deliver to the recipient.
     *
     * @returns The generated code.
     */
    generate(): Promisable<string>;

    /**
     * Hashes a plain code for storage and comparison.
     *
     * @param code - The plain code to hash.
     * @returns The hash of the code.
     */
    hash(code: string): Promisable<string>;
};
