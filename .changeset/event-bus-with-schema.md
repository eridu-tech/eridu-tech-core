---
"eridu-tech": minor
---

Add schema validation support to the `event-bus` contracts, derivables and resolvers.

- `eridu-tech/event-bus/contracts` now exports `EventMapSchema`, `EventBusSchemaSettings`, `IEventBusBase`, `IEventBusSchema` and `IEventBusResolverSchema`.
- `IEventBus` now includes `IEventBusSchema.withSchema(eventMapSchema, settings?)`, which returns a typed `IEventBusBase<TEventMap>`.
- `EventBus.withSchema()` creates a schema-validated event bus view over the same adapter.
- `IEventBusResolver` now includes `IEventBusResolverSchema.withSchema(eventMapSchema, settings?)`; `EventBusResolver` and `ProxyEventBusResolver` implement it and return a schema-validated resolver for the same adapters.
- `EventBusSchemaSettings.shouldValidateListeners` controls whether listeners also validate incoming events (default `true`).
- Schema validation errors are propagated unchanged as `ValidationError` instead of being wrapped in `UnableTo*EventBusError`.
- **Breaking change:** schema validation is configured through `withSchema()` instead of constructor settings. `eventMapSchema` and `shouldValidateListeners` were removed from `EventBusSettingsBase` (which is no longer exported) and `EventBusResolverSettings`.
