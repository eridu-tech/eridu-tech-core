import { describe, expect, test } from "vite-plus/test";

import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { httpErrorToRes } from "@/http-router/implementations/derivables/http-router/http-router/http-error-to-res.js";

describe(
    "function: httpErrorToRes",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should use the error status", () => {
            const error = HttpError.create({
                status: "409",
                message: "Conflict",
            });

            expect(httpErrorToRes(error).status).toBe(409);
        });

        test("Should serialize the error as JSON", async () => {
            const error = HttpError.create({
                status: "409",
                message: "Conflict",
                details: { reason: "already-exists" },
            });

            await expect(httpErrorToRes(error).json()).resolves.toEqual({
                name: "HttpError",
                status: "409",
                message: "Conflict",
                details: { reason: "already-exists" },
            });
        });

        test("Should copy the error headers", () => {
            const error = HttpError.create({
                status: "409",
                message: "Conflict",
                headers: { "Retry-After": "5" },
            });

            expect(httpErrorToRes(error).headers.get("retry-after")).toBe("5");
        });
    },
);
