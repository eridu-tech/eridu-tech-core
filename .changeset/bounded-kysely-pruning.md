---
"eridu-tech": minor
---

Add configurable batch limits to Kysely adapter pruning.

- Each Kysely adapter with `removeAllExpired()` accepts an optional `removeAllExpiredLimit` setting.
- Each call removes up to the configured number of expired rows, defaulting to 500.
