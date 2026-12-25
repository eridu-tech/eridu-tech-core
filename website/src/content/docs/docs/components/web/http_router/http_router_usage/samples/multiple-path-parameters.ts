import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/posts/:postId/comments/:commentId",
    method: ["GET"],
    handler: async ({ req }) => {
        const { postId, commentId } = req.params();
        return HttpRes.json({ postId, commentId });
    },
});
