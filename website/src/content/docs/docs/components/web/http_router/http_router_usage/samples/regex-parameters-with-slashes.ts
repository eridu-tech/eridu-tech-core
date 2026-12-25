import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/files/:filename{.+.png}",
    method: ["GET"],
    handler: async ({ req }) => {
        const { filename } = req.params();
        return HttpRes.json({ filename });
    },
});
