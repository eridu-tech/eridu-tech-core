import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/posts/:date{\\d{4}-\\d{2}-\\d{2}}/:title",
    method: ["GET"],
    handler: async ({ req }) => {
        const { date, title } = req.params();
        return HttpRes.json({ date, title });
    },
});
