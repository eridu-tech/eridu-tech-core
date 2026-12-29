import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { sessionToken } from "@/session/contracts/current-session.contract.js";

describe("function: sessionToken", { tags: ["Memory", "Contracts", "Session"] }, () => {
    test("Should default encrypted to false", () => {
        expect(sessionToken("myKey").encrypted).toBe(false);
    });

    test("Should set encrypted when enabled", () => {
        expect(sessionToken("myKey", { encrypted: true }).encrypted).toBe(true);
    });

    test("Should include schema and encrypted in the returned token", () => {
        const schema = z.string();

        expect(sessionToken("myKey", { schema, encrypted: true })).toEqual({
            sessionKey: "myKey",
            schema,
            encrypted: true,
        });
    });
});
