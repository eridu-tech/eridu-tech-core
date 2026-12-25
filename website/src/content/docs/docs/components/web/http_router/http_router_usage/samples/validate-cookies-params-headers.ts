import { HttpRes } from "eridu-tech/http-router";
import { z } from "zod";

import { router } from "./http-router-initial-config.js";

const cookiesSchema = z.object({ session: z.string().optional() });
const paramsSchema = z.object({ id: z.string() });
const headersSchema = z.object({ authorization: z.string() });

router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: async ({ req }) => {
        const cookies = req.cookies(cookiesSchema);
        const params = req.params(paramsSchema);
        const headers = req.headers(headersSchema);

        return HttpRes.json({
            userId: params.id,
            session: cookies.session,
            auth: headers.authorization,
        });
    },
});
