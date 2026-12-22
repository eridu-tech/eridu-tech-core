---
title: "Cache usage"
description: "The eridu-tech/cache component provides a way for storing key-value pairs with expiration independent of data storage"
sidebar:
    label: "Usage"
    order: 1
tags:
    - "cache"
    - "usage"
    - "schema"
    - "validation"
seo:
    keywords:
        - "Cache"
        - "Usage"
        - "Schema"
        - "Validation"
---

The `eridu-tech/cache` component provides a way for storing key-value pairs with expiration independent of data storage

## Initial configuration

To begin using the `Cache` class, you'll need to create and configure an instance:

```ts file=./samples/cache-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`Cache`](https://eridu-tech.github.io/eridu-tech-core/types/Cache.CacheSettingsBase.html) class.

## Cache basics

### Storing keys

Use `put` to store a value under a key, optionally with a TTL that overrides the default. An existing entry is replaced and nothing is returned:

```ts file=./samples/cache-put.ts

```

### Retrieving keys

You can retrieve the key:

```ts file=./samples/cache-get.ts

```

### Getting or storing a value

`getOrPut` returns the cached value, or stores and returns the default when the key is missing. The default can be a value or a function; function defaults run under a lock, so concurrent callers compute the value only once. Pass `ttl` and `lockTtl` through the settings:

```ts file=./samples/cache-get-or-put.ts

```

### Checking key existence

You can check if the key exists:

```ts file=./samples/cache-exists.ts

```

You can check if the key is missing:

```ts file=./samples/cache-missing.ts

```

### Removing keys

Use `getAndRemove` to read a value and remove it in one call:

```ts file=./samples/cache-get-and-remove.ts

```

Use `removeMany` to remove one or more keys. Missing keys are ignored, and nothing is returned:

```ts file=./samples/cache-remove-many.ts

```

You can clear all the keys of the given namespace:

```ts file=./samples/cache-clear.ts

```

## Patterns

### Compile time type safety

You can enforce compile time type safety by setting the cache value type:

```ts file=./samples/compile-time-type-safety.ts hide-suppressions

```

If you have multiple types you can use algeberical enums:

```ts file=./samples/cache-union-types.ts

```

Alternatively you can use different `Cache` classes with different namespaces:

```ts file=./samples/cache-multiple-namespaces.ts

```

### Runtime type safety

You can validate cache values against a standard-schema-compliant schema by providing the `schema` setting. This works with any library that implements the `StandardSchemaV1` specification, such as Zod, ArkType and Valibot.

When a schema is provided, values are validated:

- **On write** — before a value is stored, for the `put` and `getOrPut` methods.
- **On read** — when `shouldValidateOutput` is `true` (the default), values returned by `get`, `getAndRemove` and `getOrPut` are validated on retrieval. This catches malformed data already present in the cache at read time, instead of silently returning it.

If validation fails, a `ValidationError` is thrown.

```ts file=./samples/cache-runtime-validation.ts hide-suppressions

```

#### Disabling output validation

If you only want to validate values on write and skip validation when reading, set `shouldValidateOutput` to `false`:

```ts file=./samples/cache-disable-output-validation.ts

```

### Additional methods

You can retrieve the key and if it does not exist an error will be thrown:

```ts file=./samples/cache-get-or-fail.ts

```

You can retrieve the key and if it does not exist you can return a default value:

```ts file=./samples/cache-get-or.ts

```

### Separating cache reading from manipulation

The library includes 2 additional contracts:

- [`IReadableCache`](https://eridu-tech.github.io/eridu-tech-core/types/Cache.IReadableCache.html) - Allows only for reading cache.

- [`ICache`](https://eridu-tech.github.io/eridu-tech-core/types/Cache.ICache.html) - Allows for both reading and manipulating the cache.

This separation makes it easy to visually distinguish the two contracts, making it immediately obvious that they serve different purposes.

```ts file=./samples/cache-read-write-contracts.ts

```

## Further information

For further information refer to [`eridu-tech/cache`](https://eridu-tech.github.io/eridu-tech-core/modules/Cache.html) API docs.
