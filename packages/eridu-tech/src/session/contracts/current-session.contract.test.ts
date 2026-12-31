import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { sessionToken } from "@/session/contracts/current-session.contract.js";

describe("function: sessionToken", { tags: ["Memory", "Contracts", "Session"] }, () => {
    test("Should return a token without a schema", () => {
        expect(sessionToken("myKey")).toEqual({ sessionKey: "myKey" });
    });

    test("Should include schema in the returned token", () => {
        const schema = z.string();

        expect(sessionToken("myKey", { schema })).toEqual({
            sessionKey: "myKey",
            schema,
        });
    });
});
