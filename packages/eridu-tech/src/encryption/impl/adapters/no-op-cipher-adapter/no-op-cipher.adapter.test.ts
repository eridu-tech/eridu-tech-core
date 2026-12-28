import { describe, expect, test } from "vite-plus/test";

import { NoOpCipherAdapter } from "@/encryption/impl/adapters/no-op-cipher-adapter/_module-exports.js";

describe("class: NoOpCipherAdapter", { tags: ["Adapters", "Impl", "Encryption"] }, () => {
    test("Should return strings unchanged", () => {
        const cipher = new NoOpCipherAdapter();

        expect(cipher.encrypt("plaintext")).toBe("plaintext");
        expect(cipher.decrypt("plaintext")).toBe("plaintext");
    });

    test("Should return bytes unchanged", () => {
        const cipher = new NoOpCipherAdapter();
        const bytes = new Uint8Array([1, 2, 3]);

        expect(cipher.encrypt(bytes)).toBe(bytes);
        expect(cipher.decrypt(bytes)).toBe(bytes);
    });

    test("Should return an empty key", () => {
        const cipher = new NoOpCipherAdapter();

        expect(cipher.getKey()).toEqual(new Uint8Array());
    });
});
