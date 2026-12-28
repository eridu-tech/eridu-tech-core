import { describe, expect, test } from "vite-plus/test";

import { HttpReq, HttpRes } from "@/http-router/impl/core/_module-exports.js";
import {
    BearerTokenSessionIdAccessor,
    CombineSessionIdAccessor,
    CookieSessionIdAccessor,
    CustomHeaderSessionIdAccessor,
} from "@/session/impl/core/session-id-accessors/_module.js";

describe("class: CombineSessionIdAccessor", { tags: ["Core", "Impl", "Session"] }, () => {
    test("Should return the first session id found in accessor order", () => {
        const accessor = new CombineSessionIdAccessor({
            accessors: [
                new CookieSessionIdAccessor(),
                new CustomHeaderSessionIdAccessor({ headerName: "X-Session-Id" }),
            ],
        });
        const req = HttpReq.test("/")
            .addCookie("sessionId", "cookie-session-id")
            .addHeader("X-Session-Id", "header-session-id")
            .build();

        expect(accessor.get(req)).toBe("cookie-session-id");
    });

    test("Should fall through to the next accessor when an earlier one returns null", () => {
        const accessor = new CombineSessionIdAccessor({
            accessors: [
                new CookieSessionIdAccessor(),
                new CustomHeaderSessionIdAccessor({ headerName: "X-Session-Id" }),
            ],
        });
        const req = HttpReq.test("/").addHeader("X-Session-Id", "header-session-id").build();

        expect(accessor.get(req)).toBe("header-session-id");
    });

    test("Should return null when every accessor returns null", () => {
        const accessor = new CombineSessionIdAccessor({
            accessors: [
                new CookieSessionIdAccessor(),
                new BearerTokenSessionIdAccessor(),
                new CustomHeaderSessionIdAccessor({ headerName: "X-Session-Id" }),
            ],
        });

        expect(accessor.get(HttpReq.test("/").build())).toBeNull();
    });

    test("Should apply every accessor when setting the session id", () => {
        const accessor = new CombineSessionIdAccessor({
            accessors: [
                new CookieSessionIdAccessor(),
                new BearerTokenSessionIdAccessor({ writeToResponse: true }),
                new CustomHeaderSessionIdAccessor({ headerName: "X-Session-Id" }),
            ],
        });
        const res = HttpRes.create();

        expect(accessor.set(res, "session-id")).toBe(res);
        expect(res.getHeader("set-cookie")).toContain("sessionId=session-id");
        expect(res.getHeader("authorization")).toBe("Bearer session-id");
        expect(res.getHeader("x-session-id")).toBe("session-id");
    });
});
