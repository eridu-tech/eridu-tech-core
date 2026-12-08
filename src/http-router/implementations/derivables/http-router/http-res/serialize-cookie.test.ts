import { describe, expect, test, vi } from "vitest";

import { serializeCookie } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie.js";
import { TimeSpan } from "@/time-span/implementations/time-span.js";

import type { CookieEntry } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie.js";

describe(
    "function: serializeCookie",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should serialize the name, value, and sameSite", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; SameSite=Lax");
        });

        test("Should apply the secure prefix", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: "secure",
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("__Secure-session=abc123; SameSite=Lax");
        });

        test("Should apply the host prefix", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: "host",
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("__Host-session=abc123; SameSite=Lax");
        });

        test("Should serialize a Date expiry", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: new Date("2024-01-01T00:00:00.000Z"),
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe(
                "session=abc123; Expires=Mon, 01 Jan 2024 00:00:00 GMT; SameSite=Lax",
            );
        });

        test("Should serialize an expiry relative to now", () => {
            vi.useFakeTimers();
            try {
                vi.setSystemTime(new Date("2024-01-01T00:00:00.000Z"));
                expect(
                    serializeCookie({
                        name: "session",
                        value: "abc123",
                        expires: TimeSpan.fromHours(1),
                        httpOnly: false,
                        maxAge: null,
                        sameSite: "Lax",
                        priority: null,
                        prefix: null,
                        partitioned: false,
                        path: null,
                        secure: false,
                        domain: null,
                    }),
                ).toBe(
                    "session=abc123; Expires=Mon, 01 Jan 2024 01:00:00 GMT; SameSite=Lax",
                );
            } finally {
                vi.useRealTimers();
            }
        });

        test("Should serialize a numeric max age", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: 3600,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; Max-Age=3600; SameSite=Lax");
        });

        test("Should serialize a time span max age in seconds", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: TimeSpan.fromMinutes(2),
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; Max-Age=120; SameSite=Lax");
        });

        test("Should serialize the domain", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: "example.com",
                }),
            ).toBe("session=abc123; Domain=example.com; SameSite=Lax");
        });

        test("Should serialize the path", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: "/api",
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; Path=/api; SameSite=Lax");
        });

        test("Should serialize the secure flag", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: true,
                    domain: null,
                }),
            ).toBe("session=abc123; Secure; SameSite=Lax");
        });

        test("Should serialize the httpOnly flag", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: true,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; HttpOnly; SameSite=Lax");
        });

        test("Should serialize the sameSite attribute", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Strict",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; SameSite=Strict");
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "None",
                    priority: null,
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; SameSite=None");
        });

        test("Should serialize the priority", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: "High",
                    prefix: null,
                    partitioned: false,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; SameSite=Lax; Priority=High");
        });

        test("Should serialize the partitioned flag", () => {
            expect(
                serializeCookie({
                    name: "session",
                    value: "abc123",
                    expires: null,
                    httpOnly: false,
                    maxAge: null,
                    sameSite: "Lax",
                    priority: null,
                    prefix: null,
                    partitioned: true,
                    path: null,
                    secure: false,
                    domain: null,
                }),
            ).toBe("session=abc123; SameSite=Lax; Partitioned");
        });

        test("Should serialize every attribute in order", () => {
            const entry: CookieEntry = {
                name: "session",
                value: "abc123",
                expires: new Date("2024-01-01T00:00:00.000Z"),
                httpOnly: true,
                maxAge: 60,
                sameSite: "None",
                priority: "High",
                prefix: null,
                partitioned: true,
                path: "/",
                secure: true,
                domain: "example.com",
            };

            expect(serializeCookie(entry)).toBe(
                "session=abc123; Expires=Mon, 01 Jan 2024 00:00:00 GMT; Max-Age=60; Domain=example.com; Path=/; Secure; HttpOnly; SameSite=None; Priority=High; Partitioned",
            );
        });
    },
);
