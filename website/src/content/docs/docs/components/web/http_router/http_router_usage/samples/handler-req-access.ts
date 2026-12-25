import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/data",
    method: ["POST"],
    handler: async ({ req }) => {
        const jsonBody = await req.json();
        const fields = await req.fields();
        const files = await req.files();
        const formData = await req.formData();
        const params = req.params();
        const searchParams = req.searchParams();
        const headers = req.headers();
        const cookies = req.cookies();
        const text = await req.text();
        const bytes = await req.bytes();
        const webReq = req.webReq;
        const signal = req.signal;

        for await (const chunk of req) {
            console.log("CHUNK:", chunk);
        }

        return HttpRes.json({ ok: true });
    },
});
