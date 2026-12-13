import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    HttpRes,
    HttpRouter,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";
import { createFileRoute } from "@tanstack/react-router";

const router = new HttpRouter({
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
    router: defaultHttpRouterAdapter(),
    baseUrl: "/api",
});

router.endpoint({
    url: "/hello/:name?",
    method: ["GET", "HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    handler: (args) => {
        const { name } = args.req.params();
        return HttpRes.text(
            [
                `METHOD: ${args.req.method},`,
                "Hello from Next.js",
                name ?? "",
                "!",
            ]
                .filter((str) => str !== "")
                .join(" ")
                .trim(),
        );
    },
});

const handler = async ({ request }: { request: Request }) => {
    return router.fetch(request);
};
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export const Route = createFileRoute("/api/$")({
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    server: {
        handlers: {
            GET: handler,
            HEAD: handler,
            POST: handler,
            PUT: handler,
            DELETE: handler,
            PATCH: handler,
            OPTIONS: handler,
        },
    },
});
