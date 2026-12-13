import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    HttpRes,
    HttpRouter,
    HttpReq,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";
import { describe, expect, test } from "vitest";

describe("JSON body", () => {
    test("should build and send the request", async () => {
        const router = new HttpRouter({
            router: defaultHttpRouterAdapter(),
            executionContext: new ExecutionContext(
                new AlsExecutionContextAdapter(),
            ),
        });

        router.endpoint({
            url: "/users/:id",
            method: ["POST"],
            handler: async ({ req }) =>
                HttpRes.json({
                    params: req.params(),
                    body: await req.json(),
                }),
        });

        const httpReq = HttpReq.test("/users/:id")
            .setMethod("POST")
            .setHostname("https://api.example.com")
            .addParam("id", "42")
            .addSearchParams({ include: "profile" })
            .addHeader("authorization", "Bearer token")
            .addCookie("session", "abc123")
            .setJson({ name: "John" })
            .build();

        const response = await router.fetch(httpReq.webReq);
        expect(response.status).toBe(200);
    });
});
