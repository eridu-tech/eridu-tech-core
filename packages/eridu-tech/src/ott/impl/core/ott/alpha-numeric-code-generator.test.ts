import { createHmac } from "node:crypto";

import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { AlphaNumericCodeGenerator } from "@/ott/impl/core/_module-exports.js";

const SECRET = "secret";
const CODE = "AbCdEf123456";
const ALPHABET = "ACDEFHJKLMNPQRTUVWXYacdefhjkmnprtuvwxy0123456789";
const UNIFORM_UINT32_LIMIT = 4_294_967_280;

describe("class: AlphaNumericCodeGenerator", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    let codeGenerator: AlphaNumericCodeGenerator;

    beforeEach(() => {
        codeGenerator = new AlphaNumericCodeGenerator({ secret: SECRET });
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("method: generate", () => {
        test("Should generate a 10 character code by default", () => {
            const code = codeGenerator.generate();

            expect(code).toHaveLength(10);
            expect(code).toMatch(/^[ACDEFHJKLMNPQRTUVWXYacdefhjkmnprtuvwxy0-9]+$/);
        });
        test("Should generate codes from the alphabet without digit look-alikes", () => {
            const randomValues = [...Array(ALPHABET.length).keys()];
            vi.spyOn(crypto, "getRandomValues").mockImplementation(((array: Uint32Array) => {
                array[0] = randomValues.shift() ?? 0;
                return array;
            }) as typeof crypto.getRandomValues);
            codeGenerator = new AlphaNumericCodeGenerator({
                secret: SECRET,
                characterLength: ALPHABET.length,
            });

            const code = codeGenerator.generate();

            expect(code).toBe(ALPHABET);
        });
        test("Should generate a code with the configured characterLength", () => {
            codeGenerator = new AlphaNumericCodeGenerator({
                secret: SECRET,
                characterLength: 8,
            });

            const code = codeGenerator.generate();

            expect(code).toHaveLength(8);
        });
        test("Should derive each character from the generated random value", () => {
            const randomValues = [42];
            vi.spyOn(crypto, "getRandomValues").mockImplementation(((array: Uint32Array) => {
                array[0] = randomValues.shift() ?? 0;
                return array;
            }) as typeof crypto.getRandomValues);
            codeGenerator = new AlphaNumericCodeGenerator({
                secret: SECRET,
                characterLength: 1,
            });

            const code = codeGenerator.generate();

            expect(code).toBe("4");
        });
        test("Should skip random values that fall outside the uniform range", () => {
            const randomValues = [UNIFORM_UINT32_LIMIT, 21];
            const getRandomValuesSpy = vi.spyOn(crypto, "getRandomValues").mockImplementation(((
                array: Uint32Array,
            ) => {
                array[0] = randomValues.shift() ?? 0;
                return array;
            }) as typeof crypto.getRandomValues);
            codeGenerator = new AlphaNumericCodeGenerator({
                secret: SECRET,
                characterLength: 1,
            });

            const code = codeGenerator.generate();

            expect(code).toBe("c");
            expect(getRandomValuesSpy).toHaveBeenCalledTimes(2);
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
            const hash = await codeGenerator.hash("AbCdEf123456");
            const otherHash = await codeGenerator.hash("654321fEdCbA");

            expect(otherHash).not.toBe(hash);
        });
        test("Should return different hashes for different secrets", async () => {
            const otherCodeGenerator = new AlphaNumericCodeGenerator({ secret: "other-secret" });

            const hash = await codeGenerator.hash(CODE);
            const otherHash = await otherCodeGenerator.hash(CODE);

            expect(otherHash).not.toBe(hash);
        });
    });
});
