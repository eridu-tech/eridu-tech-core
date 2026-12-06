import { describe, expect, test } from "vitest";

import { buildWebRes } from "@/http-router/implementations/derivables/http-router/http-res/build-web-res.js";

import type { BuildWebResSettings } from "@/http-router/implementations/derivables/http-router/http-res/build-web-res.js";

describe(
    "function: buildWebRes",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createSettings(
            overrides: Partial<BuildWebResSettings> = {},
        ): BuildWebResSettings {
            return {
                body: null,
                status: null,
                statusText: null,
                headers: new Headers(),
                ...overrides,
            };
        }

        function createArrayBuffer(content: string): ArrayBuffer {
            const bytes = new TextEncoder().encode(content);
            const buffer = new ArrayBuffer(bytes.length);
            new Uint8Array(buffer).set(bytes);
            return buffer;
        }

        test("Should default to status 200", () => {
            expect(buildWebRes(createSettings()).status).toBe(200);
        });

        test("Should use the configured status", () => {
            expect(buildWebRes(createSettings({ status: 404 })).status).toBe(
                404,
            );
        });

        test("Should use the configured status text", () => {
            const response = buildWebRes(
                createSettings({ status: 404, statusText: "Not Found" }),
            );
            expect(response.statusText).toBe("Not Found");
        });

        test("Should pass the headers through", () => {
            const headers = new Headers({ "X-Custom": "value" });
            expect(
                buildWebRes(createSettings({ headers })).headers.get(
                    "x-custom",
                ),
            ).toBe("value");
        });

        test("Should return a Response without a body when body is null", () => {
            expect(buildWebRes(createSettings()).body).toBeNull();
        });

        test("Should support a string body", async () => {
            const response = buildWebRes(createSettings({ body: "hello" }));
            await expect(response.text()).resolves.toBe("hello");
        });

        test("Should support a Uint8Array body", async () => {
            const body = new TextEncoder().encode("hello");
            const response = buildWebRes(createSettings({ body }));
            await expect(response.text()).resolves.toBe("hello");
        });

        test("Should support an ArrayBuffer body", async () => {
            const body = createArrayBuffer("hello");
            const response = buildWebRes(createSettings({ body }));
            await expect(response.text()).resolves.toBe("hello");
        });

        test("Should convert an async iterable body into a stream", async () => {
            async function* generate(): AsyncGenerator<Uint8Array> {
                await Promise.resolve();
                yield new TextEncoder().encode("hello");
                yield new TextEncoder().encode(" world");
            }

            const response = buildWebRes(createSettings({ body: generate() }));

            expect(response.body).toBeInstanceOf(ReadableStream);
            await expect(response.text()).resolves.toBe("hello world");
        });
    },
);
