---
title: "Env accessor"
description: "The eridu-tech/env-accessor component provides easy type-safe access to enviroment variables. It supports multiple sources (sync/async), schema validati..."
sidebar:
    order: 7
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/env-accessor` component provides easy type-safe access to enviroment variables.
It supports multiple sources (sync/async), schema validation, and convenient access patterns.

## EnvAccessor class

### Initial configuration

```ts file=./samples/env-accessor-initial-config.ts

```

### Accessing enviroment variables

#### get

Will return null if PORT enviroment field is missing:

```ts file=./samples/get.ts

```

#### getOr

Will return default value if NODE_ENV enviroment field is missing:

```ts file=./samples/get-or.ts

```

#### getAll

Returns the whole validated environment config object after initialization:

```ts file=./samples/get-all.ts

```

## IEnvAccessor contract

The `IEnvAccessor` contract defines the contract for environment variable access. It provides type-safe methods for retrieving environment variables.

> [!NOTE]
>
> See the [`IEnvAccessor`](/api/env-accessor/contracts/type-aliases/ienvaccessor/) API docs for the contract type signature and [`BaseEnvConfig`](/api/env-accessor/contracts/type-aliases/baseenvconfig/).

## Further information

For further information refer to [`env-accessor`](/api/env-accessor/) API docs.
