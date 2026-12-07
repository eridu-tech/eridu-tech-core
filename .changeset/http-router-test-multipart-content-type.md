---
"eridu-tech": patch
---

`HttpReq.test(...).setFormData(...)` now sends the correct `Content-Type` header for multipart bodies.

- The test request builder no longer sets `Content-Type: multipart/form-data` itself. The `multipart/form-data; boundary=...` header is generated from the `FormData` body, so the request has the boundary the parser needs.
- Multipart requests built with `HttpReq.test()` can now be read back with `fields()`, `formData()`, and `files()` — directly or through `HttpRouter` — instead of failing because the boundary was missing.
