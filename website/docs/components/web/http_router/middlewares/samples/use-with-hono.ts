import { Hono } from "hono";

import { use } from "eridu-tech/http-router/middlewares";

import type { WinterTcRequestHandler } from "eridu-tech/http-router/contracts";

const app = new Hono();

app.get("/users", (c) => c.json({ users: [] }));

const handler = use(app.fetch as WinterTcRequestHandler, [
    async (request, next) => {
        const response = await next(request);
        response.headers.set("x-powered-by", "eridu-tech");
        return response;
    },
]);

export default handler;
