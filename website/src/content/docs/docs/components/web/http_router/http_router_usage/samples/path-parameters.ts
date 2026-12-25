import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: async ({ req }) => {
        const params = req.params();
        return HttpRes.json({ userId: params.id });
    },
});
