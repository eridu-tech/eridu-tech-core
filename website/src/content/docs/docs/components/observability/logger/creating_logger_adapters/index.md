---
title: "Creating Log adapters"
description: "In order to create an adapter you need to implement the ILogAdapter contract. It declares a single log method that receives one fully built LogData re..."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "logger"
    - "creating-adapters"
    - "transports"
seo:
    keywords:
        - "Logger"
        - "Creating adapters"
        - "Transports"
        - "ILogAdapter"
        - "LogData"
---

## Implementing your custom ILogAdapter

In order to create an adapter you need to implement the [`ILogAdapter`](/api/log/contracts/type-aliases/ilogadapter/) contract. It declares a single `log` method that receives one fully built [`LogData`](/api/log/contracts/type-aliases/logdata/) record, so your implementation only has to format and output it.

> [!NOTE]
>
> Each entry is a [`LogData`](/api/log/contracts/type-aliases/logdata/) record. See the [API docs](/api/log/contracts/type-aliases/logdata/) for the complete list of fields.

Transports may throw. When `log` fails, the `Log` wraps the error in `UnableToLogError`, preserving the original error as the `cause`.

```ts file=./samples/custom-log-transport.ts

```

## Further information

For further information refer to [`eridu-tech/log`](/api/log/) API docs.
