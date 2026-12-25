import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/resource",
    method: ["GET"],
    handler: async () => HttpRes.text("GET /resource"),
});

router.endpoint({
    url: "/resource",
    method: ["POST"],
    handler: async () => HttpRes.text("POST /resource"),
});

router.endpoint({
    url: "/resource",
    method: ["PUT"],
    handler: async () => HttpRes.text("PUT /resource"),
});

router.endpoint({
    url: "/resource",
    method: ["DELETE"],
    handler: async () => HttpRes.text("DELETE /resource"),
});
