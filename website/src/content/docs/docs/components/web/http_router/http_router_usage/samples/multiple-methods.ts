import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/resource",
    method: ["GET", "POST"],
    handler: async ({ req }) => {
        return HttpRes.text(`Method ${req.method}`);
    },
});
