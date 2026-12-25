import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/cache",
    method: ["PURGE"],
    handler: async () => HttpRes.text("PURGE Method /cache"),
});
