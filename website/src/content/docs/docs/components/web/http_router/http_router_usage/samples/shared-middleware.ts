import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.use(async ({ next }) => {
    const start = Date.now();
    const response = await next();
    const duration = Date.now() - start;
    response.setHeader("X-Response-Time", String(duration));
    return response;
});

router.endpoint({
    url: "/api/data",
    method: ["GET"],
    handler: async () => HttpRes.json({ data: "test" }),
});
