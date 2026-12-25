---
title: "Serde"
description: "The eridu-tech/serde component provides seamless way to serialize/deserialize data and adding custom serialization/deserialization logic for custom data..."
sidebar:
    order: 4
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/serde` component provides seamless way to serialize/deserialize data and adding custom serialization/deserialization logic for custom data types.

`serialize` and `deserialize` are synchronous, and so are the `isApplicable`, `serialize` and `deserialize` methods of the custom transformers.

## Initial configuration

```ts file=./samples/serde-initial-config.ts

```

## Serde basics

### Serializing and deserializing values

Here is an example of serializing and deserializing a value.

```ts file=./samples/serialize.ts

```

### Custom serialization and deserialization logic

The `registerCustom` method offers control over serialization and deserialization behavior. It accepts an optional transformer name prefix and returns the serde for chaining.

```ts file=./samples/register-custom.ts

```

> [!NOTE]
>
> Note the `ISerdeTransformer` object can be dynamically created.

### ProxySerde

`ProxySerde<TSerializedValue>` is an `IFlexibleSerde` that delegates to a serde resolved through its settings. It is exported from `eridu-tech/serde` and `eridu-tech/serde/proxy-serde`.

`ProxySerdeSettings<TSerializedValue>` builds on the reusable `ProxyResolverSettings<IFlexibleSerde<TSerializedValue>>` type from `eridu-tech/utilities/contracts` and adds an `onAfterInit` callback:

- `get` — plain function from `ProxyResolverSettings`, called on every `serialize()` and `deserialize()` call, and when a scheduled `registerCustom()` listener runs, to obtain the underlying serde.
- `onAfterInit` — callback that schedules a listener to run when the container initializes. `registerCustom()` uses it to defer transformer registration until the resolved serde is ready.

`serialize()` and `deserialize()` delegate to the serde returned by `get` on every call. `registerCustom()` schedules transformer registration through `onAfterInit`; registering a transformer after the container has been initialized throws `LateRegistrationDiError`. `registerCustom()` returns the proxy for chaining.

```ts file=./samples/proxy-serde.ts

```

## Provider functions

Every serde implementation has a provider function exported from its module entrypoint:

- `superJsonSerdeProvider(settings?)` — from `eridu-tech/serde/super-json-serde`. It accepts `SuperJsonSerdeProviderSettings` (with an optional `enhance` callback), registers a `SuperJsonSerde` under the `superJsonSerde` token, and returns `SuperJsonSerdeExports`.
- `noOpSerdeProvider<TSerializedValue>()` — from `eridu-tech/serde/no-op-serde`. It takes no arguments, registers a `NoOpSerde<TSerializedValue>` under the `noOpSerde` token, and returns `NoOpSerdeExports<TSerializedValue>`.

Pass a provider function to `container.registerProvider()` to register it and receive its tokens:

```ts file=./samples/serde-providers.ts

```

## Patterns

### Usage with other components

When using `Serde` class instance there is no need to call `serialize` and `deserialize` manually. Because components like `Cache` handle it automatically through their adapter.

```ts file=./samples/with-cache.ts

```

> [!NOTE]
>
> Note you should use one `Serde` class instance accross all components and register all serializable objects before component usage.

## Separating serialization, deserialization and registering custom serialization/deserialization logic

The library includes 5 additional contracts:

- `ISerializer` - Allows only for serialization.

- `IDeserializer` - Allows only for deserialization.

- `ISerde` - Allows for both serialization and deserialization.

- `ISerdeRegister` - Allows only for registering custom serialization/deserialization logic.

- `IFlexibleSerde` – Allows for both serialization, deserialization and for registering custom serialization/deserialization logic.

This separation makes it easy to visually distinguish the contracts, making it immediately obvious that they serve different purposes.

## Further information

For further information refer to [`eridu-tech/serde`](/api/serde/) API docs.
