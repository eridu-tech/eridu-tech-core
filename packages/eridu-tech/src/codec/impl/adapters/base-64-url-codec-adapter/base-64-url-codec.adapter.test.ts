import { beforeEach, describe, expect, test } from "vite-plus/test";

import { Base64UrlCodecAdapter } from "@/codec/impl/adapters/base-64-url-codec-adapter/_module-exports.js";

const SAMPLES = [
    { name: "empty", value: "" },
    { name: "simple ascii", value: "hello" },
    { name: "url special characters", value: "a/b?c=d+e" },
    { name: "file path", value: "folder/nested/file name.txt" },
    { name: "latin characters", value: "héllo wörld" },
    { name: "unicode characters", value: "日本語 🚀" },
    {
        name: "all printable ascii",
        value: Array.from({ length: 0x7f - 0x20 }, (_, index) => {
            return String.fromCharCode(0x20 + index);
        }).join(""),
    },
    { name: "large ascii", value: "The quick brown fox jumps over the lazy dog. ".repeat(1_000) },
    { name: "large unicode", value: "日本語 🚀 ".repeat(500) },
] as const;

describe("class: Base64UrlCodecAdapter", { tags: ["Memory", "Adapters", "Impl", "Codec"] }, () => {
    let adapter: Base64UrlCodecAdapter;

    beforeEach(() => {
        adapter = new Base64UrlCodecAdapter();
    });

    describe("method: encode", () => {
        test.each(SAMPLES)("Should match Buffer base64url output for $name", ({ value }) => {
            expect(adapter.encode(value)).toBe(Buffer.from(value).toString("base64url"));
        });
    });

    describe("method: decode", () => {
        test.each(SAMPLES)("Should decode Buffer base64url output for $name", ({ value }) => {
            const encoded = Buffer.from(value).toString("base64url");

            expect(adapter.decode(encoded)).toBe(value);
        });
    });
});
