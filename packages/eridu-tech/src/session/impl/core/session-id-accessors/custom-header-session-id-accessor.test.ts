import { describe, expect, test } from "vite-plus/test";

import { HttpReq, HttpRes } from "@/http-router/impl/core/_module-exports.js";
import { CustomHeaderSessionIdAccessor } from "@/session/impl/core/session-id-accessors/custom-header-session-id-accessor.js";

describe(
    "class: CustomHeaderSessionIdAccessor",
    { tags: ["Middlewares", "Impl", "Session"] },
    () => {
        test("Should read a custom header regardless of casing", () => {
            const accessor = new CustomHeaderSessionIdAccessor({
                headerName: "X-Session-Id",
            });
            const req = HttpReq.test("/").addHeader("X-Session-Id", "session-id").build();

            expect(accessor.get(req)).toBe("session-id");
        });

        test("Should return null when the custom header is missing", () => {
            const accessor = new CustomHeaderSessionIdAccessor({
                headerName: "X-Session-Id",
            });

            expect(accessor.get(HttpReq.test("/").build())).toBeNull();
        });

        test("Should write the session id to the custom response header", () => {
            const accessor = new CustomHeaderSessionIdAccessor({
                headerName: "X-Session-Id",
            });
            const res = HttpRes.create();

            expect(accessor.set(res, "session-id")).toBe(res);
            expect(res.getHeader("x-session-id")).toBe("session-id");
        });
    },
);
