import { describe, expect, test } from "vitest";

import { resolveFileInputs } from "@/http-router/implementations/derivables/http-router/http-req/resolve-file-inputs.js";
import { callInvocable } from "@/utilities/_module-exports.js";

describe(
    "function: resolveFileInputs",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should convert every static definition into a dynamic one", () => {
            const fileDef = resolveFileInputs({ docs: {} })["docs"];
            if (fileDef === undefined) {
                throw new Error("Expected the definition to be resolved");
            }

            expect(callInvocable(fileDef, null)).toBe(
                "A required file is missing.",
            );
        });

        test("Should keep an undefined definition as it is", () => {
            const resolved = resolveFileInputs({ docs: undefined });

            expect(resolved["docs"]).toBeUndefined();
        });

        test("Should keep a dynamic definition as it is", () => {
            const fileDef = () => "Invalid file";

            const resolved = resolveFileInputs({ docs: fileDef });

            expect(resolved["docs"]).toBe(fileDef);
        });

        test("Should return an empty record when there are no inputs", () => {
            expect(resolveFileInputs({})).toEqual({});
        });
    },
);
