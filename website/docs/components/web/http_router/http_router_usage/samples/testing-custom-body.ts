import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    HttpRes,
    HttpRouter,
    HttpReq,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";
import { describe, expect, test } from "vitest";

describe("Custom body", () => {
    test("should build and send the request", async () => {
        const router = new HttpRouter({
            router: defaultHttpRouterAdapter(),
            executionContext: new ExecutionContext(
                new AlsExecutionContextAdapter(),
            ),
        });

        router.endpoint({
            url: "/raw",
            method: ["POST"],
            handler: async ({ req }) => HttpRes.text(await req.text()),
        });

        const httpReq = HttpReq.test("/raw")
            .setMethod("POST")
            .setBody(new Blob(["raw data"]))
            .build();

        const response = await router.fetch(httpReq.webReq);
        expect(response.status).toBe(200);
    });
});
