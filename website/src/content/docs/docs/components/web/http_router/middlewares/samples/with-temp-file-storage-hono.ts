import { S3Client } from "@aws-sdk/client-s3";
import { Hono } from "hono";

import { S3FileStorageAdapter } from "eridu-tech/file-storage/s3-file-storage-adapter";
import { use } from "eridu-tech/http-router";
import { withTempFileStorage } from "eridu-tech/http-router/middlewares";
import { ToTempFileStorageAdapter } from "eridu-tech/http-router/to-temp-file-storage-adapter";

import type { WinterTcRequestHandler } from "eridu-tech/http-router/contracts";

const app = new Hono();

app.post("/upload", async (c) => {
    // The middleware already parsed the body, so reading the form does not
    // buffer the upload again.
    const formData = await c.req.formData();
    const avatar = formData.get("avatar") as File;

    return c.json({
        contentType: avatar.type,
        text: await avatar.text(),
    });
});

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

const handler = use(
    app.fetch as WinterTcRequestHandler,
    withTempFileStorage({
        adapter: new ToTempFileStorageAdapter(s3FileStorageAdapter),
    }),
);

export default handler;
