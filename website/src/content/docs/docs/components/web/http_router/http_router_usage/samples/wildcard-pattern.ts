import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/wild/*/card",
    method: ["GET"],
    handler: async () => HttpRes.text("GET /wild/*/card"),
});
