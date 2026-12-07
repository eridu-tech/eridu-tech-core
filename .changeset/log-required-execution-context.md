---
"eridu-tech": minor
---

`Log` now requires an execution context.

- `LogSettings.executionContext` is no longer optional — pass the context that scopes `span`, `scopedMetadata`, and the group name. Use `AlsExecutionContextAdapter` in Node.js.
- The hidden no-op fallback is gone, so logging can no longer silently drop spans and scoped metadata because no context was supplied.
