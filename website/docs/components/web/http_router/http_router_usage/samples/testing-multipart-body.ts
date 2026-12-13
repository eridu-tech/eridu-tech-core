import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    HttpRes,
    HttpRouter,
    HttpReq,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";
import { describe, expect, test } from "vitest";

describe("Multipart body", () => {
    test("should send multipart form with file uploads", async () => {
        const router = new HttpRouter({
            router: defaultHttpRouterAdapter(),
            executionContext: new ExecutionContext(
                new AlsExecutionContextAdapter(),
            ),
        });

        router.endpoint({
            url: "/upload",
            method: ["POST"],
            handler: async ({ req }) => {
                const files = await req.files();
                const content = await files
                    .getOrFail("avatar")
                    .firstOrFail()
                    .asText();
                return HttpRes.json({ uploaded: content.length > 0 });
            },
        });

        const httpReq = HttpReq.test("/upload")
            .setMethod("POST")
            .setFormData({
                fields: { description: "my file" },
                files: {
                    avatar: new TextEncoder().encode("file content").buffer,
                },
            })
            .build();

        const response = await router.fetch(httpReq.webReq);
        expect(response.status).toBe(200);
    });
});
