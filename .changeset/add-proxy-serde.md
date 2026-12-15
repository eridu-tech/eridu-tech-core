---
"eridu-tech": minor
---

Add generic `ProxySerde<TSerializedValue>`, an `IFlexibleSerde` that delegates to a serde resolved through a `get` callback.

- `serialize()` and `deserialize()` delegate to the resolved serde on each call.
- `registerCustom()` schedules transformer registration through `onAfterInit`, so registration runs when the container initializes. Registering after initialization throws `LateRegistrationDiError`.
- Exported from `eridu-tech/serde` and `eridu-tech/serde/proxy-serde`.

```ts
import { ProxySerde } from "eridu-tech/serde";

const serde = new ProxySerde<string>({
    get: () => container.resolveOrFail(serdeToken),
    onAfterInit: (listener) => {
        container.onAfterInit({ serdeToken }, async () => {
            await listener();
        });
    },
});
```
