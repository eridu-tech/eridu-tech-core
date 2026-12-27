import { beforeEach, describe, expect, test } from "vite-plus/test";

import { Base64UrlCodecAdapter } from "@/codec/impl/adapters/base-64-url-codec-adapter/_module-exports.js";
import { FileUrlAdapter } from "@/http-router/impl/core/file-storage-endpoints/file-url-adapter.js";
import { FileUrlSigner } from "@/http-router/impl/core/file-storage-endpoints/file-url-signer.js";

const SERVER_URL = "https://example.com";
const PREFIX = "file-storage";
const DOWNLOAD_URL_PREFIX = `${SERVER_URL}/${PREFIX}/download/`;
const UPLOAD_URL_PREFIX = `${SERVER_URL}/${PREFIX}/upload/`;

describe("class: FileUrlAdapter", { tags: ["Memory", "Core", "Impl", "HttpRouter"] }, () => {
    let codec: Base64UrlCodecAdapter;
    let signer: FileUrlSigner;
    let adapter: FileUrlAdapter;

    beforeEach(() => {
        codec = new Base64UrlCodecAdapter();
        signer = new FileUrlSigner("test-secret");
        adapter = new FileUrlAdapter({
            signer,
            codec,
            serverUrl: SERVER_URL,
            prefix: PREFIX,
            publicKeyPrefixes: ["public/", "avatars/"],
        });
    });

    describe("method: getPublicUrl", () => {
        test("Should return an encoded public URL for a matching prefix", async () => {
            const key = "public/folder/file name.txt";

            expect(await adapter.getPublicUrl(key)).toBe(
                `${SERVER_URL}/${PREFIX}/public/${codec.encode(key)}`,
            );
        });

        test("Should accept any configured public prefix", async () => {
            const key = "avatars/user.png";

            expect(await adapter.getPublicUrl(key)).toBe(
                `${SERVER_URL}/${PREFIX}/public/${codec.encode(key)}`,
            );
        });

        test("Should throw when the key does not match a public prefix", () => {
            expect(() => {
                return adapter.getPublicUrl("private/secret.txt");
            }).toThrow('Key "private/secret.txt" is not publicly accessible');
        });
    });

    describe("method: getSignedDownloadUrl", () => {
        test("Should generate a signed download URL with an encoded payload", async () => {
            const settings = {
                expirationInSeconds: 60,
                contentType: "text/plain",
                contentDisposition: "attachment",
            };
            const url = await adapter.getSignedDownloadUrl("folder/file.txt", settings);

            expect(url.startsWith(DOWNLOAD_URL_PREFIX)).toBe(true);
            const payload = JSON.parse(codec.decode(url.slice(DOWNLOAD_URL_PREFIX.length))) as {
                key: string;
                expirationInSeconds: number;
                contentType: string | null;
                contentDisposition: string | null;
                signature: string;
            };
            expect(payload).toMatchObject({
                key: "folder/file.txt",
                ...settings,
            });
            expect(await signer.verify(payload.signature)).toEqual({
                key: "folder/file.txt",
                ...settings,
            });
        });

        test("Should encode keys with unicode characters", async () => {
            const url = await adapter.getSignedDownloadUrl("folder/日本語.txt", {
                expirationInSeconds: 30,
                contentType: null,
                contentDisposition: null,
            });

            expect(url.startsWith(DOWNLOAD_URL_PREFIX)).toBe(true);
            const payload = JSON.parse(codec.decode(url.slice(DOWNLOAD_URL_PREFIX.length))) as {
                key: string;
            };
            expect(payload.key).toBe("folder/日本語.txt");
        });
    });

    describe("method: getSignedUploadUrl", () => {
        test("Should generate a signed upload URL with an encoded payload", async () => {
            const settings = {
                expirationInSeconds: 30,
                contentType: "image/png",
            };
            const url = await adapter.getSignedUploadUrl("folder/image.png", settings);

            expect(url.startsWith(UPLOAD_URL_PREFIX)).toBe(true);
            const payload = JSON.parse(codec.decode(url.slice(UPLOAD_URL_PREFIX.length))) as {
                key: string;
                expirationInSeconds: number;
                contentType: string | null;
                signature: string;
            };
            expect(payload).toMatchObject({
                key: "folder/image.png",
                ...settings,
            });
            expect(await signer.verify(payload.signature)).toEqual({
                key: "folder/image.png",
                ...settings,
            });
        });
    });
});
