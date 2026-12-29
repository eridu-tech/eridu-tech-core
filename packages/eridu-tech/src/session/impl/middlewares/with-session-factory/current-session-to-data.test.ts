import { describe, expect, test } from "vite-plus/test";

import { sessionToken } from "@/session/contracts/_module-exports.js";
import { currentSessionToData } from "@/session/impl/middlewares/with-session-factory/current-session-to-data.js";

import type { SessionEntry } from "@/session/contracts/_module-exports.js";

describe("function: currentSessionToData", { tags: ["Middlewares", "Impl", "Session"] }, () => {
    test("Should convert entries with string keys and tokens to an object", () => {
        const entries: Array<SessionEntry> = [
            ["name", "Ada"],
            [sessionToken("age"), 30],
        ];

        expect(currentSessionToData(entries)).toStrictEqual({ name: "Ada", age: 30 });
    });
    test("Should return an empty object for an empty iterable", () => {
        expect(currentSessionToData([])).toStrictEqual({});
    });
});
