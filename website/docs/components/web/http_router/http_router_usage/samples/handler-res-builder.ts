import { HttpRes } from "eridu-tech/http-router";
import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/response",
    method: ["GET"],
    handler: async () => {
        const res = HttpRes.create();
        return res
            .setStatus(201)
            .setHeader("X-Custom", "value")
            .setBody("Created");
    },
});
