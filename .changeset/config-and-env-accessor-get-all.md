---
"eridu-tech": minor
---

Add `getAll` to `IConfigAccessor` and `IEnvAccessor`.

- `IConfigAccessor.getAll()` returns the whole configuration object.
- `IEnvAccessor.getAll()` returns the whole validated environment config object and throws `UninitializedEnvAccessorError` before initialization.
