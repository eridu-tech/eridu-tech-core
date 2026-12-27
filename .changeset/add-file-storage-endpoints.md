---
"eridu-tech": minor
---

Add HTTP file storage endpoints and a DI provider for storage adapters that cannot create signed upload or download URLs.

- `fileStorageEndpoints` registers signed `PUT /upload/:payload` and `GET /download/:payload` routes, plus a public `GET /public/:key` route, under a configured prefix. Signed payloads are base64url encoded and verified with an HMAC signature.
- `fileStorageEndpointsProvider` registers those endpoints on the configured router after container initialization. It accepts the router and file storage adapter as DI tokens, a prefix, and a signing secret.
- `IFileUrlSigner` is exported from `eridu-tech/http-router/contracts` for custom signer implementations.
