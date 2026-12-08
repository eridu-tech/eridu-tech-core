---
"eridu-tech": minor
---

Add the `withTempFileStorage` WinterTC middleware for parsing `multipart/form-data` requests into temp storage.

- `withTempFileStorage({ adapter, multipartSettings?, createFileId? })` parses the request before the next handler, writes file parts through an `ITempFileStorageAdapter`, and passes a `ParsedMultipartRequest` whose `formData()` returns the already-parsed fields. Non-multipart requests are passed through unchanged.
- `multipartSettings` accepts `FileSize` values for `maxHeaderSize`, `maxFileSize` and `maxTotalSize` plus `maxParts`. Defaults match `parseMultipartRequest`: an 8 KB header, 2 MB per part, 1000 parts and `maxFileSize × 20 + 1 MB` in total.
- File parts are stored under generated ids and exposed as `LazyFile` values, so fields can be read without buffering the upload.
- An unparsable body throws `MultipartParsingError` with the parser error as `cause`; a stored file that has disappeared throws `TempFileNotFoundError`.
- `ITempFileStorageAdapter` is exported from `eridu-tech/http-router/contracts`, the middleware from `eridu-tech/http-router/middlewares`, and `eridu-tech/http-router/to-temp-file-storage-adapter` exports `ToTempFileStorageAdapter`, which reuses any `IFileStorageAdapter` as temp storage.

```ts
const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
    middlewares: withTempFileStorage({
        adapter: new ToTempFileStorageAdapter(new MemoryFileStorageAdapter()),
        multipartSettings: { maxFileSize: FileSize.fromMegaBytes(5) },
    }),
});

router.endpoint({
    url: "/upload",
    method: ["POST"],
    handler: async ({ req }) => {
        const files = await req.files({
            avatar: { contentType: "image/png" },
        });
        const avatar = files.getOrFail("avatar").firstOrFail();
        return HttpRes.json({ name: avatar.name });
    },
});
```
