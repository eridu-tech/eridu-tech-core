import { createHmac } from "node:crypto";

import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { RandomCodeGenerator } from "@/ott/impl/core/_module-exports.js";

const SECRET = "secret";
const CODE = "code";
const CODE_BYTES = [0xfb, 0xff, 0xbf];

describe("class: RandomCodeGenerator", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    let codeGenerator: RandomCodeGenerator;

    beforeEach(() => {
        codeGenerator = new RandomCodeGenerator({ secret: SECRET });
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("method: generate", () => {
        test("Should generate a 256 character code by default", () => {
            const code = codeGenerator.generate();

            expect(code).toHaveLength(256);
        });
        test("Should draw 256 random bytes by default", () => {
            const getRandomValuesSpy = vi.spyOn(crypto, "getRandomValues");

            codeGenerator.generate();

            expect(getRandomValuesSpy).toHaveBeenCalledOnce();
            expect(getRandomValuesSpy.mock.calls[0]?.[0]).toHaveLength(256);
        });
        test("Should generate a code with the configured byteLength", () => {
            codeGenerator = new RandomCodeGenerator({
                secret: SECRET,
                byteLength: 32,
            });

            const code = codeGenerator.generate();

            expect(code).toHaveLength(32);
        });
        test("Should map the generated random bytes to characters", () => {
            vi.spyOn(crypto, "getRandomValues").mockImplementation(((array: Uint8Array) => {
                array.set(CODE_BYTES);
                return array;
            }) as typeof crypto.getRandomValues);
            codeGenerator = new RandomCodeGenerator({
                secret: SECRET,
                byteLength: CODE_BYTES.length,
            });

            const code = codeGenerator.generate();

            expect(Array.from(code, (character) => character.charCodeAt(0))).toEqual(CODE_BYTES);
        });
    });

    describe("method: hash", () => {
        test("Should hash the code with hmac sha256 using the configured secret", async () => {
            const expectedHash = createHmac("sha256", SECRET).update(CODE).digest("hex");

            const hash = await codeGenerator.hash(CODE);

            expect(hash).toBe(expectedHash);
        });
        test("Should return the same hash for the same code", async () => {
            const hash = await codeGenerator.hash(CODE);
            const otherHash = await codeGenerator.hash(CODE);

            expect(otherHash).toBe(hash);
        });
        test("Should return different hashes for different codes", async () => {
            const hash = await codeGenerator.hash("code");
            const otherHash = await codeGenerator.hash("other-code");

            expect(otherHash).not.toBe(hash);
        });
        test("Should return different hashes for different secrets", async () => {
            const otherCodeGenerator = new RandomCodeGenerator({ secret: "other-secret" });

            const hash = await codeGenerator.hash(CODE);
            const otherHash = await otherCodeGenerator.hash(CODE);

            expect(otherHash).not.toBe(hash);
        });
    });
});
