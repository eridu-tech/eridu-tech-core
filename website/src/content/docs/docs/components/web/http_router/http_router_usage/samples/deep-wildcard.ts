import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/static/*",
    method: ["GET"],
    handler: async () => HttpRes.text("Static file"),
});
