import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { sessionToken } from "@/session/contracts/_module-exports.js";
import { sessionTokenToString } from "@/session/impl/middlewares/with-session-factory/session-token-to-string.js";

describe("function: sessionTokenToString", { tags: ["Middlewares", "Impl", "Session"] }, () => {
    test("Should return the sessionKey when given a token without schema", () => {
        expect(sessionTokenToString(sessionToken("myKey"))).toBe("myKey");
    });
    test("Should return the sessionKey when given a token with schema and encryption", () => {
        expect(
            sessionTokenToString(sessionToken("myKey", { schema: z.string(), encrypted: true })),
        ).toBe("myKey");
    });
});
