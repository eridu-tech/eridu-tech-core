import { describe, expect, test } from "vite-plus/test";

import { HttpReq, HttpRes } from "@/http-router/impl/core/_module-exports.js";
import { BearerTokenSessionIdAccessor } from "@/session/impl/core/session-id-accessors/_module.js";

describe("class: BearerTokenSessionIdAccessor", { tags: ["Core", "Impl", "Session"] }, () => {
    test("Should read a bearer token regardless of scheme casing", () => {
        const accessor = new BearerTokenSessionIdAccessor();
        const req = HttpReq.test("/").addHeader("Authorization", "bearer session-id").build();

        expect(accessor.get(req)).toBe("session-id");
    });

    test("Should return null when the authorization header is missing or not bearer", () => {
        const accessor = new BearerTokenSessionIdAccessor();

        expect(accessor.get(HttpReq.test("/").build())).toBeNull();
        expect(
            accessor.get(HttpReq.test("/").addHeader("Authorization", "Basic credentials").build()),
        ).toBeNull();
    });

    test("Should not write the session id to the response by default", () => {
        const accessor = new BearerTokenSessionIdAccessor();
        const res = HttpRes.create();

        expect(accessor.set(res, "session-id")).toBe(res);
        expect(res.getHeader("authorization")).toBeNull();
    });

    test("Should write the bearer token when explicitly enabled", () => {
        const accessor = new BearerTokenSessionIdAccessor({ writeToResponse: true });
        const res = HttpRes.create();

        expect(accessor.set(res, "session-id")).toBe(res);
        expect(res.getHeader("authorization")).toBe("Bearer session-id");
    });
});
