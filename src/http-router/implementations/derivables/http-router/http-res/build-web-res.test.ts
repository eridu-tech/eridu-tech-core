import { describe, expect, test } from "vite-plus/test";

import { buildWebRes } from "@/http-router/implementations/derivables/http-router/http-res/build-web-res.js";
import { encode } from "@/test-utilities/functions/_module.js";

describe(
    "function: buildWebRes",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should default to status 200", () => {
            expect(
                buildWebRes({
                    body: null,
                    status: null,
                    statusText: null,
                    headers: new Headers(),
                }).status,
            ).toBe(200);
        });

        test("Should use the configured status", () => {
            expect(
                buildWebRes({
                    body: null,
                    status: 404,
                    statusText: null,
                    headers: new Headers(),
                }).status,
            ).toBe(404);
        });

        test("Should use the configured status text", () => {
            const response = buildWebRes({
                body: null,
                status: 404,
                statusText: "Not Found",
                headers: new Headers(),
            });
            expect(response.statusText).toBe("Not Found");
        });

        test("Should pass the headers through", () => {
            const headers = new Headers({ "X-Custom": "value" });
            expect(
                buildWebRes({
                    body: null,
                    status: null,
                    statusText: null,
                    headers,
                }).headers.get("x-custom"),
            ).toBe("value");
        });

        test("Should return a Response without a body when body is null", () => {
            expect(
                buildWebRes({
                    body: null,
                    status: null,
                    statusText: null,
                    headers: new Headers(),
                }).body,
            ).toBeNull();
        });

        test("Should support a string body", async () => {
            const response = buildWebRes({
                body: "hello",
                status: null,
                statusText: null,
                headers: new Headers(),
            });
            await expect(response.text()).resolves.toBe("hello");
        });

        test("Should support a Uint8Array body", async () => {
            const body = encode("hello");
            const response = buildWebRes({
                body,
                status: null,
                statusText: null,
                headers: new Headers(),
            });
            await expect(response.text()).resolves.toBe("hello");
        });

        test("Should support an ArrayBuffer body", async () => {
            const bytes = encode("hello");
            const body = new ArrayBuffer(bytes.length);
            new Uint8Array(body).set(bytes);
            const response = buildWebRes({
                body,
                status: null,
                statusText: null,
                headers: new Headers(),
            });
            await expect(response.text()).resolves.toBe("hello");
        });

        test("Should convert an async iterable body into a stream", async () => {
            async function* generate(): AsyncGenerator<Uint8Array> {
                await Promise.resolve();
                yield encode("hello");
                yield encode(" world");
            }

            const response = buildWebRes({
                body: generate(),
                status: null,
                statusText: null,
                headers: new Headers(),
            });

            expect(response.body).toBeInstanceOf(ReadableStream);
            await expect(response.text()).resolves.toBe("hello world");
        });
    },
);
