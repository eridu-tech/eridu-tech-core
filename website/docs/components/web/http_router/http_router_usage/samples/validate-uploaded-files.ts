import { FileSize } from "eridu-tech/file-size";
import { HttpRes } from "eridu-tech/http-router";
import { router } from "./http-router-initial-config.js";

import type { FileInputs } from "eridu-tech/http-router/contracts";

const fileInputs = {
    avatar: {
        contentType: "image/png",
        maxFileSize: FileSize.fromMegaBytes(5),
        name: /\.png$/,
        max: 1,
        optional: false,
    },
    docs: (collection) =>
        collection !== null && collection.size() > 2
            ? "Too many documents"
            : null,
} satisfies FileInputs;

router.endpoint({
    url: "/upload-avatar",
    method: ["POST"],
    handler: async ({ req }) => {
        const files = await req.files(fileInputs);

        const file = files.getOrFail("avatar").firstOrFail();
        const content = await file.asBytes();

        return HttpRes.json({ name: file.name });
    },
});
