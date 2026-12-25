import { contextToken } from "eridu-tech/execution-context/contracts";
import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

const REQ_ID = contextToken<string>("REQ_ID");
const CURRENT_DATE = contextToken<string>("CURRENT_DATE");

router.use(async ({ req, next }) => {
    req.context.put(REQ_ID, crypto.randomUUID());
    req.context.put(CURRENT_DATE, new Date().toISOString());
    return await next();
});

router.endpoint({
    url: "/track",
    method: ["GET"],
    handler: async ({ req }) => {
        const requestId = req.context.getOrFail(REQ_ID);
        const startTime = req.context.getOrFail(CURRENT_DATE);
        return HttpRes.text(`Request ${String(requestId)} processed`);
    },
});
