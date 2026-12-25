import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/admin",
    method: ["GET"],
    handler: async () => HttpRes.text("Admin panel"),
    middlewares: (builder) =>
        builder.use(async ({ req, next }) => {
            const authHeader = req.headers()["authorization"];
            if (!authHeader) {
                return HttpRes.create().setStatus(401).setBody("Unauthorized");
            }
            return await next();
        }),
});
