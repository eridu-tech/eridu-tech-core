import { use } from "eridu-tech/http-router/middlewares";

async function coreHandler(request: Request): Promise<Response> {
    return Response.json({ path: new URL(request.url).pathname });
}

const handler = use(coreHandler, [
    async (request, next) => {
        const start = Date.now();
        const response = await next(request);
        response.headers.set(
            "x-response-time",
            `${String(Date.now() - start)}ms`,
        );
        return response;
    },
    async (request, next) => {
        if (request.headers.get("authorization") === null) {
            return new Response("Unauthorized", { status: 401 });
        }
        return next(request);
    },
]);

const response = await handler(
    new Request("https://example.com/users", {
        headers: { authorization: "Bearer token" },
    }),
);
