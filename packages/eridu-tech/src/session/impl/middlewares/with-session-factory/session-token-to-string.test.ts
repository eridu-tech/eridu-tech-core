import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { sessionToken } from "@/session/contracts/_module-exports.js";
import { sessionTokenToString } from "@/session/impl/middlewares/with-session-factory/session-token-to-string.js";

describe("function: sessionTokenToString", { tags: ["Middlewares", "Impl", "Session"] }, () => {
    test("Should return the key when given a string", () => {
        expect(sessionTokenToString("myKey")).toBe("myKey");
    });
    test("Should return the sessionKey when given a SessionToken without schema", () => {
        expect(sessionTokenToString(sessionToken("myKey"))).toBe("myKey");
    });
    test("Should return the sessionKey when given a SessionToken with schema", () => {
        expect(sessionTokenToString(sessionToken("myKey", { schema: z.string() }))).toBe("myKey");
    });
});
