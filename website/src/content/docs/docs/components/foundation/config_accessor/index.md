---
title: "Config accessor"
description: "The eridu-tech/config-accessor component provides standardized type-safe access to domain configuration variables. It supports optional schema validatio..."
sidebar:
    order: 6
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/config-accessor` component provides standardized type-safe access to domain configuration variables. It supports optional schema validation useful accessing dynamic configurations (e.g tenneat configurations).

## ConfigAccessor class

### Initial configuration

```ts file=./samples/config-accessor-initial-config.ts

```

### Accessing configuration variables

#### get

Will return null if path is missing:

```ts file=./samples/get.ts

```

> [!NOTE]
>
> Note you can only access fields up to 2 levels deep.

#### getOr

Will return default value if path is missing:

```ts file=./samples/get-or.ts

```

#### getAll

Returns the whole configuration object:

```ts file=./samples/get-all.ts

```

## IConfigAccessor contract

> [!NOTE]
>
> See the [`IConfigAccessor`](/api/config-accessor/contracts/type-aliases/iconfigaccessor/) API docs for the contract type signature, [`BaseConfig`](/api/config-accessor/contracts/type-aliases/baseconfig/), and [`FieldConfigValue`](/api/config-accessor/contracts/type-aliases/fieldconfigvalue/).

## Further information

For further information refer to [`config-accessor`](/api/config-accessor/) API docs.
