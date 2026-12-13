import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    HttpRes,
    HttpRouter,
    HttpReq,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";
import { describe, expect, test } from "vitest";

describe("URL-encoded body", () => {
    test("should build and send the request", async () => {
        const router = new HttpRouter({
            router: defaultHttpRouterAdapter(),
            executionContext: new ExecutionContext(
                new AlsExecutionContextAdapter(),
            ),
        });

        router.endpoint({
            url: "/submit",
            method: ["POST"],
            handler: async ({ req }) => HttpRes.json(await req.formData()),
        });

        const httpReq = HttpReq.test("/submit")
            .setMethod("POST")
            .setFormUrlEncoded({ username: "john", role: "admin" })
            .build();

        const response = await router.fetch(httpReq.webReq);
        expect(response.status).toBe(200);
    });
});
