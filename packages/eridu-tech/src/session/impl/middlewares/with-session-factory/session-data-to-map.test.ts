import { describe, expect, test } from "vite-plus/test";

import { sessionDataToMap } from "@/session/impl/middlewares/with-session-factory/session-data-to-map.js";

describe("function: sessionDataToMap", { tags: ["Middlewares", "Impl", "Session"] }, () => {
    test("Should convert entries to a map", () => {
        expect(sessionDataToMap({ name: "Ada", age: 30 })).toStrictEqual(
            new Map<string, unknown>([
                ["name", "Ada"],
                ["age", 30],
            ]),
        );
    });
    test("Should return an empty map for empty data", () => {
        expect(sessionDataToMap({})).toStrictEqual(new Map<string, unknown>());
    });
});
