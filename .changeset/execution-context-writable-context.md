---
"eridu-tech": minor
---

Add the `IWritableContext` contract and `ContextToken` schema validation to `eridu-tech/execution-context/contracts`.

- `IWritableContext` exposes the write side of the execution context: `add`, `put`, `update`, `remove`, the numeric increment/decrement helpers, the array push helpers, and `when()`. Every method returns `IContext`, so calls stay chainable.
- `IContext` is now `IReadableContext & IWritableContext`. Its runtime shape is unchanged, and the read-only `IReadableContext` view can still be passed to code that must not mutate the context.
- `contextToken(id, settings?)` now accepts `ContextTokenSettings<TType>` with an optional Standard Schema (`schema`), stored as `ContextToken.schema`. When a token has a schema, the context validates values written through `add`, `put`, `update`, and their increment/decrement/push variants, as well as values read through `get`, `getOr`, and `getOrFail`, throwing `ValidationError` when validation fails.
- `ContextToken.id` has been renamed to `ContextToken.contextKey`, `ContextToken._type` is now optional, and `tokenToString` has been removed.
