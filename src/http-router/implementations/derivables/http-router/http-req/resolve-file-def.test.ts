import { describe, expect, test } from "vitest";

import { resolveFileDef } from "@/http-router/implementations/derivables/http-router/http-req/resolve-file-def.js";
import { callInvocable } from "@/utilities/_module-exports.js";

describe(
    "function: resolveFileDef",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return the same definition when given a dynamic one", () => {
            const fileDef = () => null;

            expect(resolveFileDef(fileDef)).toBe(fileDef);
        });

        test("Should convert a static definition into a dynamic one", () => {
            const fileDef = resolveFileDef({ optional: true });

            expect(callInvocable(fileDef, null)).toBeNull();
        });

        test("Should validate with the converted definition", () => {
            const fileDef = resolveFileDef({});

            expect(callInvocable(fileDef, null)).toBe(
                "A required file is missing.",
            );
        });
    },
);
