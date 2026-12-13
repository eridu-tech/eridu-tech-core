import { S3Client } from "@aws-sdk/client-s3";

import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

import { FileSize } from "eridu-tech/file-size";
import { S3FileStorageAdapter } from "eridu-tech/file-storage/s3-file-storage-adapter";
import {
    HttpRes,
    HttpRouter,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";
import { withTempFileStorage } from "eridu-tech/http-router/middlewares";
import { ToTempFileStorageAdapter } from "eridu-tech/http-router/to-temp-file-storage-adapter";
import { TimeSpan } from "eridu-tech/time-span";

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
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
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
    handler: async ({ req }) => {
        const files = await req.files();
        const avatar = files.getOrFail("avatar").firstOrFail();

        return HttpRes.json({
            name: avatar.name,
            contentType: avatar.contentType,
            sizeInBytes: avatar.fileSize.toBytes(),
            text: await avatar.asText(),
        });
    },
});

// Temp files are never deleted by the middleware, so clear them on an interval
// to remove the ones that are no longer used. A job scheduler works as well.
setInterval(() => {
    void tempStorage.clear();
}, TimeSpan.fromHours(1).toMilliseconds());
