---
"eridu-tech": minor
---

Add the `IWritableContext` contract and `ContextToken` schema validation to `eridu-tech/execution-context/contracts`.

- `IWritableContext` exposes the write side of the execution context: `add`, `put`, `update`, `remove`, the numeric increment/decrement helpers, the array push helpers, and `when()`. Every method returns `IContext`, so calls stay chainable.
- `IContext` is now `IReadableContext & IWritableContext`. Its runtime shape is unchanged, and the read-only `IReadableContext` view can still be passed to code that must not mutate the context.
- `contextToken(id, settings?)` now accepts `ContextTokenSettings<TType>` with an optional Standard Schema (`schema`), stored as `ContextToken.schema`. When a token has a schema, the context validates values written through `add`, `put`, `update`, and their increment/decrement/push variants, as well as values read through `get`, `getOr`, and `getOrFail`, throwing `ValidationError` when validation fails.
- `ContextToken.id` has been renamed to `ContextToken.contextKey`, `ContextToken._type` is now optional, and `tokenToString` has been removed.
- Add `makeSerializableFactory(serdes)` to `eridu-tech/execution-context`. It registers a context-token transformer with one or more serdes and returns a function that produces serializable copies of context tokens. Tokens created through it round-trip through the registered serde(s) by their `contextKey` label, so they can be serialized and restored across boundaries (for example, an event bus adapter carrying execution context across servers).

```ts
import { makeSerializableFactory } from "eridu-tech/execution-context";
import { contextToken } from "eridu-tech/execution-context/contracts";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";

const serde = new SuperJsonSerdeAdapter();
const makeSerializable = makeSerializableFactory(serde);
const requestId = makeSerializable(contextToken<string>("REQUEST_ID"));
```
