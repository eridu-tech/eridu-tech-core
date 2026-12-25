import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/animal/:name?",
    method: ["GET"],
    handler: async () => HttpRes.text("Animal!"),
});
