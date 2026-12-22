import { HttpRes } from "eridu-tech/http-router";
import { router } from "./http-router-initial-config.js";

router.group(() => {
    router.endpoint({
        url: "/nested",
        method: ["GET"],
        handler: async () => HttpRes.text("Nested route"),
    });
});
