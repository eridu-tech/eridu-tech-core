import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

router.endpoint({
    url: "/upload",
    method: ["POST"],
    handler: async ({ req }) => {
        const files = await req.files();

        const avatar = files.getOrFail("avatar").firstOrFail();

        for (const document of files.getOrFail("documents")) {
            console.log(document.name);
        }

        const content = await avatar.asText();
        const name = avatar.name;
        const type = avatar.contentType;
        const size = avatar.fileSize;

        return HttpRes.json({
            name,
            type,
            sizeInBytes: size.toBytes(),
            content,
        });
    },
});
