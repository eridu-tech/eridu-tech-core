import { describe, expect, test } from "vitest";

import { serializeCookiePut } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie-put.js";

describe(
    "function: serializeCookiePut",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should serialize with the default settings", () => {
            expect(serializeCookiePut("session", "abc123")).toBe(
                "session=abc123; SameSite=Lax",
            );
        });

        test("Should serialize an empty value", () => {
            expect(serializeCookiePut("session", "")).toBe(
                "session=; SameSite=Lax",
            );
        });

        test("Should serialize all provided settings", () => {
            expect(
                serializeCookiePut("session", "abc123", {
                    path: "/api",
                    domain: "example.com",
                    secure: true,
                    httpOnly: true,
                    maxAge: 60,
                    sameSite: "Strict",
                    priority: "High",
                    partitioned: true,
                    prefix: "secure",
                }),
            ).toBe(
                "__Secure-session=abc123; Max-Age=60; Domain=example.com; Path=/api; Secure; HttpOnly; SameSite=Strict; Priority=High; Partitioned",
            );
        });

        test("Should serialize an expiry", () => {
            expect(
                serializeCookiePut("session", "abc123", {
                    expires: new Date("2024-01-01T00:00:00.000Z"),
                }),
            ).toBe(
                "session=abc123; Expires=Mon, 01 Jan 2024 00:00:00 GMT; SameSite=Lax",
            );
        });
    },
);
