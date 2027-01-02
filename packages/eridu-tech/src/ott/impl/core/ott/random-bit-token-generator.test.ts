import { createHmac } from "node:crypto";

import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { RandomBitTokenGenerator } from "@/ott/impl/core/_module-exports.js";

const SECRET = "secret";
const TOKEN = "token";
const TOKEN_BYTES = [0xfb, 0xff, 0xbf];

describe("class: RandomBitTokenGenerator", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    let tokenGenerator: RandomBitTokenGenerator;

    beforeEach(() => {
        tokenGenerator = new RandomBitTokenGenerator({ secret: SECRET });
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("method: generate", () => {
        test("Should generate a 256 byte token by default", () => {
            const token = tokenGenerator.generate();

            expect(token).toBeInstanceOf(Uint8Array);
            expect(token).toHaveLength(256);
        });
        test("Should draw 256 random bytes by default", () => {
            const getRandomValuesSpy = vi.spyOn(crypto, "getRandomValues");

            tokenGenerator.generate();

            expect(getRandomValuesSpy).toHaveBeenCalledOnce();
            expect(getRandomValuesSpy.mock.calls[0]?.[0]).toHaveLength(256);
        });
        test("Should generate a token with the configured byteLength", () => {
            tokenGenerator = new RandomBitTokenGenerator({
                secret: SECRET,
                byteLength: 32,
            });

            const token = tokenGenerator.generate();

            expect(token).toHaveLength(32);
        });
        test("Should return the generated random bytes", () => {
            vi.spyOn(crypto, "getRandomValues").mockImplementation(((array: Uint8Array) => {
                array.set(TOKEN_BYTES);
                return array;
            }) as typeof crypto.getRandomValues);
            tokenGenerator = new RandomBitTokenGenerator({
                secret: SECRET,
                byteLength: TOKEN_BYTES.length,
            });

            const token = tokenGenerator.generate();

            expect(Array.from(token)).toEqual(TOKEN_BYTES);
        });
    });

    describe("method: hash", () => {
        test("Should hash the token with hmac sha256 using the configured secret", async () => {
            const expectedHash = createHmac("sha256", SECRET).update(TOKEN).digest("hex");

            const hash = await tokenGenerator.hash(TOKEN);

            expect(hash).toBe(expectedHash);
        });
        test("Should return the same hash for the same token", async () => {
            const hash = await tokenGenerator.hash(TOKEN);
            const otherHash = await tokenGenerator.hash(TOKEN);

            expect(otherHash).toBe(hash);
        });
        test("Should return different hashes for different tokens", async () => {
            const hash = await tokenGenerator.hash("token");
            const otherHash = await tokenGenerator.hash("other-token");

            expect(otherHash).not.toBe(hash);
        });
        test("Should return different hashes for different secrets", async () => {
            const otherTokenGenerator = new RandomBitTokenGenerator({ secret: "other-secret" });

            const hash = await tokenGenerator.hash(TOKEN);
            const otherHash = await otherTokenGenerator.hash(TOKEN);

            expect(otherHash).not.toBe(hash);
        });
    });
});
