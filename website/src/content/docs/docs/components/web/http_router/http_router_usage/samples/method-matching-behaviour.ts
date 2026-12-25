import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/only-get",
    method: ["GET"],
    handler: async () => HttpRes.text("Only GET"),
});
