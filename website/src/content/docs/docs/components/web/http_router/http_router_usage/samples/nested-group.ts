import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.group("/api", () => {
    router.use(async ({ next }) => {
        const response = await next();
        response.setHeader("X-Api", "true");
        return response;
    });

    router.group("/admin", () => {
        router.endpoint({
            url: "/panel",
            method: ["GET"],
            // GET /api/admin/panel — inherits the /api middleware.
            handler: async () => HttpRes.text("Admin panel"),
        });
    });
});

// Registered outside the group: the /api middleware does not run here.
router.endpoint({
    url: "/health",
    method: ["GET"],
    handler: async () => HttpRes.text("OK"),
});
