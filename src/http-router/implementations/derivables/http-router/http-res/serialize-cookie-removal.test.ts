import { describe, expect, test, vi } from "vitest";

import { serializeCookieRemoval } from "@/http-router/implementations/derivables/http-router/http-res/serialize-cookie-removal.js";

describe(
    "function: serializeCookieRemoval",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function withFrozenTime(fn: () => void): void {
            vi.useFakeTimers();
            try {
                vi.setSystemTime(new Date("2024-01-01T00:00:00.000Z"));
                fn();
            } finally {
                vi.useRealTimers();
            }
        }

        test("Should serialize a cookie that expired in the past", () => {
            withFrozenTime(() => {
                const expires = new Date(
                    Date.now() - 1825 * 24 * 60 * 60 * 1000,
                ).toUTCString();

                expect(serializeCookieRemoval("session")).toBe(
                    `session=; Expires=${expires}; Max-Age=0; SameSite=Lax`,
                );
            });
        });

        test("Should serialize the provided scope", () => {
            withFrozenTime(() => {
                const expires = new Date(
                    Date.now() - 1825 * 24 * 60 * 60 * 1000,
                ).toUTCString();

                expect(
                    serializeCookieRemoval("session", {
                        path: "/api",
                        domain: "example.com",
                        secure: true,
                    }),
                ).toBe(
                    `session=; Expires=${expires}; Max-Age=0; Domain=example.com; Path=/api; Secure; SameSite=Lax`,
                );
            });
        });

        test("Should omit httpOnly, priority, and partitioning", () => {
            withFrozenTime(() => {
                const cookie = serializeCookieRemoval("session");

                expect(cookie).not.toContain("HttpOnly");
                expect(cookie).not.toContain("Priority");
                expect(cookie).not.toContain("Partitioned");
            });
        });
    },
);
