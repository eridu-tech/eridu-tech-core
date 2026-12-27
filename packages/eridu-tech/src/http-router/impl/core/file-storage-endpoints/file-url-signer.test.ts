import { beforeEach, describe, expect, test } from "vite-plus/test";

import { FileUrlSigner } from "@/http-router/impl/core/file-storage-endpoints/file-url-signer.js";

const SECRET = "test-secret";

describe("class: FileUrlSigner", { tags: ["Memory", "Core", "Impl", "HttpRouter"] }, () => {
    let signer: FileUrlSigner;

    beforeEach(() => {
        signer = new FileUrlSigner(SECRET);
    });

    describe("method: signature", () => {
        test("Should create a signature that verify accepts", async () => {
            const payload = { key: "folder/file.txt", expirationInSeconds: 60 };
            const signed = await signer.signature(payload);

            expect(await signer.verify(signed)).toEqual(payload);
        });

        test("Should preserve unicode characters and dots in the payload", async () => {
            const payload = { key: "folder/日本語.file.txt", contentType: "text/plain" };
            const signed = await signer.signature(payload);

            expect(await signer.verify(signed)).toEqual(payload);
        });

        test("Should produce different signatures for different payloads", async () => {
            const first = await signer.signature({ key: "a" });
            const second = await signer.signature({ key: "b" });

            expect(first).not.toBe(second);
        });
    });

    describe("method: verify", () => {
        test("Should return null when the signature has no separator", async () => {
            expect(await signer.verify("invalid")).toBeNull();
        });

        test("Should return null when the signature is not 64 hex characters", async () => {
            const payload = encodeURIComponent(JSON.stringify({ key: "a" }));

            expect(await signer.verify(`${payload}.abc`)).toBeNull();
        });

        test("Should return null when the signature contains non hex characters", async () => {
            const payload = encodeURIComponent(JSON.stringify({ key: "a" }));

            expect(await signer.verify(`${payload}.${"z".repeat(64)}`)).toBeNull();
        });

        test("Should return null when the payload is tampered with", async () => {
            const signed = await signer.signature({ key: "a" });
            const separator = signed.lastIndexOf(".");
            const signature = signed.slice(separator + 1);
            const tamperedPayload = encodeURIComponent(JSON.stringify({ key: "b" }));

            expect(await signer.verify(`${tamperedPayload}.${signature}`)).toBeNull();
        });

        test("Should return null when the signature is tampered with", async () => {
            const signed = await signer.signature({ key: "a" });
            const separator = signed.lastIndexOf(".");
            const payload = signed.slice(0, separator);
            const signature = signed.slice(separator + 1);
            const tamperedSignature = `${signature.startsWith("0") ? "1" : "0"}${signature.slice(1)}`;

            expect(await signer.verify(`${payload}.${tamperedSignature}`)).toBeNull();
        });

        test("Should return null when signed with a different secret", async () => {
            const signed = await signer.signature({ key: "a" });
            const otherSigner = new FileUrlSigner("other-secret");

            expect(await otherSigner.verify(signed)).toBeNull();
        });

        test("Should return null when the payload cannot be decoded", async () => {
            expect(await signer.verify(`%.${"0".repeat(64)}`)).toBeNull();
        });
    });
});
