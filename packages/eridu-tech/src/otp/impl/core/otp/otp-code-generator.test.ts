import { createHmac } from "node:crypto";

import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { OtpCodeGenerator } from "@/otp/impl/core/_module-exports.js";

const SECRET = "secret";
const CODE = "123456";
const UNIFORM_UINT32_LIMIT = 4_294_967_290;

describe("class: OtpCodeGenerator", { tags: ["Memory", "Core", "Impl", "Otp"] }, () => {
    let codeGenerator: OtpCodeGenerator;

    beforeEach(() => {
        codeGenerator = new OtpCodeGenerator({ secret: SECRET });
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("method: generate", () => {
        test("Should generate a six digit code by default", () => {
            const code = codeGenerator.generate();

            expect(code).toHaveLength(6);
            expect(code).toMatch(/^\d+$/);
        });
        test("Should generate a code with the configured codeLength", () => {
            codeGenerator = new OtpCodeGenerator({
                secret: SECRET,
                codeLength: 8,
            });

            const code = codeGenerator.generate();

            expect(code).toHaveLength(8);
        });
        test("Should derive each digit from the generated random value", () => {
            const randomValues = [42];
            vi.spyOn(crypto, "getRandomValues").mockImplementation(((array: Uint32Array) => {
                array[0] = randomValues.shift() ?? 0;
                return array;
            }) as typeof crypto.getRandomValues);
            codeGenerator = new OtpCodeGenerator({
                secret: SECRET,
                codeLength: 1,
            });

            const code = codeGenerator.generate();

            expect(code).toBe("2");
        });
        test("Should skip random values that fall outside the uniform range", () => {
            const randomValues = [UNIFORM_UINT32_LIMIT, 21];
            const getRandomValuesSpy = vi.spyOn(crypto, "getRandomValues").mockImplementation(((
                array: Uint32Array,
            ) => {
                array[0] = randomValues.shift() ?? 0;
                return array;
            }) as typeof crypto.getRandomValues);
            codeGenerator = new OtpCodeGenerator({
                secret: SECRET,
                codeLength: 1,
            });

            const code = codeGenerator.generate();

            expect(code).toBe("1");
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
            const hash = await codeGenerator.hash("123456");
            const otherHash = await codeGenerator.hash("654321");

            expect(otherHash).not.toBe(hash);
        });
        test("Should return different hashes for different secrets", async () => {
            const otherCodeGenerator = new OtpCodeGenerator({ secret: "other-secret" });

            const hash = await codeGenerator.hash(CODE);
            const otherHash = await otherCodeGenerator.hash(CODE);

            expect(otherHash).not.toBe(hash);
        });
    });
});
