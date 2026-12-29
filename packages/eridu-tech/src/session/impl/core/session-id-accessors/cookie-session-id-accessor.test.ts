import { describe, expect, test } from "vite-plus/test";

import { HttpReq, HttpRes } from "@/http-router/impl/core/_module-exports.js";
import { CookieSessionIdAccessor } from "@/session/impl/core/session-id-accessors/_module.js";

describe("class: CookieSessionIdAccessor", { tags: ["Core", "Impl", "Session"] }, () => {
    test("Should read and write the default session id cookie", () => {
        const accessor = new CookieSessionIdAccessor();
        const req = HttpReq.test("/").addCookie("sessionId", "session-id").build();
        const res = HttpRes.create();

        expect(accessor.get(req)).toBe("session-id");
        expect(accessor.set(res, "new-session-id")).toBe(res);
        const setCookie = res.getHeader("set-cookie") ?? "";
        expect(setCookie).toContain("sessionId=new-session-id");
        expect(setCookie).toContain("HttpOnly");
        expect(setCookie).toContain("Secure");
        expect(setCookie).toContain("SameSite=Lax");
        expect(setCookie).toContain("Path=/");
    });

    test("Should use the configured cookie name and settings", () => {
        const accessor = new CookieSessionIdAccessor({
            cookieName: "custom-session",
            httpOnly: false,
            secure: false,
            sameSite: "Strict",
            path: "/api",
        });
        const req = HttpReq.test("/").addCookie("custom-session", "custom-id").build();
        const res = HttpRes.create();

        expect(accessor.get(req)).toBe("custom-id");
        accessor.set(res, "new-id");

        const setCookie = res.getHeader("set-cookie") ?? "";
        expect(setCookie).toContain("custom-session=new-id");
        expect(setCookie).toContain("Path=/api");
        expect(setCookie).toContain("SameSite=Strict");
        expect(setCookie).not.toContain("HttpOnly");
        expect(setCookie).not.toContain("Secure");
    });

    test("Should return null when the cookie is missing", () => {
        const accessor = new CookieSessionIdAccessor();

        expect(accessor.get(HttpReq.test("/").build())).toBeNull();
    });
});
