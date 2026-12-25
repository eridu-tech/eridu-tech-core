import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.group("/api", () => {
    router.endpoint({
        url: "/users",
        method: ["GET"],
        handler: async () => HttpRes.json({ users: [] }),
    });

    router.endpoint({
        url: "/users/:id",
        method: ["GET"],
        handler: async ({ req }) => {
            const { id } = req.params();
            return HttpRes.json({ userId: id });
        },
    });
});
