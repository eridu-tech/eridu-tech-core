---
"eridu-tech": minor
---

Replace the event-map event bus API with typed event tokens and inline token schema validation.

### Contracts (`eridu-tech/event-bus/contracts`)

- Add `EventToken<TEvent>`, `EventTokenSettings<TEvent>` and the `eventToken(eventName, settings?)` helper, along with `ToEventTokenDeps`, `Events`, and `InferEvents`.
- `IEventListenable` and `IEventDispatcher` now operate on event tokens:
    - `addListener`, `removeListener`, and `subscribe` accept either a single `EventToken` or an event-name-to-token map.
    - `listenOnce`, `asPromise`, `subscribeOnce`, and `dispatch` accept an `EventToken`.
    - Map listeners receive `InferEvents<TEvents>` (each payload tagged with its map key as `type`); single-token listeners receive the raw event payload.
- `IEventBus` is now the non-generic intersection of `IEventListenable` and `IEventDispatcher`.
- `IEventBusResolver<TAdapters>` now picks `addListener` from `IEventListenable` and returns an `IEventDispatcher` from `use()`.
- Token schemas (`EventToken.schema`) validate event data on `dispatch` and before listener callbacks.
- **Breaking change:** remove the event-map API types (`BaseEventMap`, `EventMapSchema`, `EventBusSchemaSettings`, `EventWithType`, `InferEvent`, `IEventBusBase`, `IEventBusSchema`, `IEventBusResolverSchema`) and the `withSchema()` methods from `IEventBus` and `IEventBusResolver`.

### Derivables

- `EventBus` now implements the token-based `IEventBus`, validates `token.schema`, and tags map-listener payloads with their map key as `type`. Remove `withSchema()`, `defineEventMapSchema()`, and the internal `withEventBusSchema` plugin.
- `EventBusResolver<TAdapters>` and `ProxyEventBusResolver<TAdapters>` support single-token and token-map `addListener`, return an `IEventDispatcher` from `use()`, and remove the event-map generic and `withSchema()`.
- `ProxyEventDispatcher` dispatches with an `EventToken`.
- Add an internal `isEventToken` guard shared by the event bus and resolvers.

### Middlewares

- `withDispatchBeforeFactory`, `withDispatchAfterFactory`, and `withDispatchOnErrorFactory` settings now take `token: EventToken<TEvent>` instead of an event-map generic plus `type: eventName`.
- Middleware `payload` callbacks return `TEvent | null`; returning `null` skips dispatch.
- `use()` continues to select a specific adapter, and dispatch calls pass the event token directly.

### Adapters

- `MemoryEventBusAdapter`, `RedisEventBusAdapter`, `PostgresEventBusAdapter`, and `MongodbEventBusAdapter` accept an optional `executionContext` and carry serializable execution-context entries from `dispatch` to listener callbacks.
- The context is serialized at dispatch time and restored before the listener runs, so propagation also works across servers through Redis, PostgreSQL, or MongoDB, provided both sides register the serializable context tokens with their serde (for example via `makeSerializableFactory`).

## Usage examples

### EventBus: single event listener

Before:

```ts
import { EventBus } from "eridu-tech/event-bus";

type EventMap = {
    "user.created": { userId: string };
};

const eventBus = new EventBus<EventMap>({ adapter });

await eventBus.addListener("user.created", (event) => {
    console.log(event.userId);
});
```

After:

```ts
import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";

const userCreated = eventToken<{ userId: string }>("user.created");
const eventBus = new EventBus({ adapter });

await eventBus.addListener(userCreated, (event) => {
    console.log(event.userId);
});
```

### EventBus: multiple event listeners

Before:

```ts
import { EventBus } from "eridu-tech/event-bus";

type EventMap = {
    "user.created": { userId: string };
    "user.deleted": { userId: string };
};

const eventBus = new EventBus<EventMap>({ adapter });

await eventBus.addListener(["user.created", "user.deleted"], (event) => {
    if (event.type === "user.created") {
        console.log(event.userId);
    }
});
```

After:

```ts
import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";

const userCreated = eventToken<{ userId: string }>("user.created");
const userDeleted = eventToken<{ userId: string }>("user.deleted");
const eventBus = new EventBus({ adapter });

await eventBus.addListener(
    {
        userCreated,
        userDeleted,
    },
    (event) => {
        if (event.type === "userCreated") {
            console.log(event.userId);
        }
    },
);
```

### `withDispatchAfterFactory`

Before:

```ts
import { EventBusResolver } from "eridu-tech/event-bus";
import { withDispatchAfterFactory } from "eridu-tech/event-bus/middlewares";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { use } from "eridu-tech/middleware";

type EventMap = {
    "user.created": { userId: string; name: string };
};

const eventBusResolver = new EventBusResolver<"memory", EventMap>({
    adapters: { memory: new MemoryEventBusAdapter() },
    defaultAdapter: "memory",
});
const withDispatchAfter = withDispatchAfterFactory(eventBusResolver);

const wrappedCreateUser = use(
    createUser,
    withDispatchAfter({
        type: "user.created",
        payload: ({ args, returnValue }) => ({
            userId: args[0],
            name: returnValue,
        }),
    }),
);
```

After:

```ts
import { EventBusResolver } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { withDispatchAfterFactory } from "eridu-tech/event-bus/middlewares";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { use } from "eridu-tech/middleware";

const userCreated = eventToken<{ userId: string; name: string }>(
    "user.created",
);
const eventBusResolver = new EventBusResolver({
    adapters: { memory: new MemoryEventBusAdapter() },
    defaultAdapter: "memory",
});
const withDispatchAfter = withDispatchAfterFactory(eventBusResolver);

const wrappedCreateUser = use(
    createUser,
    withDispatchAfter({
        token: userCreated,
        payload: ({ args, returnValue }) => ({
            userId: args[0],
            name: returnValue,
        }),
    }),
);
```
