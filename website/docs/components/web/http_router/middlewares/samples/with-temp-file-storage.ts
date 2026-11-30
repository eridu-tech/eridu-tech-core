import { S3Client } from "@aws-sdk/client-s3";

import { FileSize } from "eridu-tech/file-size";
import { S3FileStorageAdapter } from "eridu-tech/file-storage/s3-file-storage-adapter";
import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
import { withTempFileStorage } from "eridu-tech/http-router/middlewares";
import { ToTempFileStorageAdapter } from "eridu-tech/http-router/to-temp-file-storage-adapter";

const s3Client = new S3Client({
    credentials: {
        accessKeyId: "AWS_ACCESS_KEY_ID",
        secretAccessKey: "AWS_SECRET_ACCESS_KEY",
    },
    region: "AWS_REGION",
});
const s3FileStorageAdapter = new S3FileStorageAdapter({
    client: s3Client,
    bucket: "bucket",
});

const tempStorage = new ToTempFileStorageAdapter(s3FileStorageAdapter);

const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    middlewares: withTempFileStorage({
        adapter: tempStorage,
        multipartSettings: {
            maxFileSize: FileSize.fromMegaBytes(5),
            maxParts: 10,
        },
    }),
});

router.endpoint({
    url: "/upload",
    method: ["POST"],
    handler: async ({ req, json }) => {
        const files = await req.files();
        const avatar = files["avatar"].firstOrFail();

        return json({
            name: avatar.name,
            contentType: avatar.contentType,
            sizeInBytes: avatar.fileSize.toBytes(),
            text: await avatar.asText(),
        });
    },
});

// Detached temp files are kept until they are removed, so clear them from a
// scheduled job.
await tempStorage.clear();
