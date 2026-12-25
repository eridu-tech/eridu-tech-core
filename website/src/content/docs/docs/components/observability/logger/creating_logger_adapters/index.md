---
title: "Creating Log adapters"
description: "In order to create an adapter you need to implement the ILogAdapter contract. It declares a single log method that receives one fully built LogData re..."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "logger"
    - "creating-adapters"
seo:
    keywords:
        - "Logger"
        - "Creating adapters"
        - "Adapters"
        - "ILogAdapter"
        - "LogData"
---

## Implementing your custom ILogAdapter

In order to create an adapter you need to implement the [`ILogAdapter`](/api/log/contracts/type-aliases/ilogadapter/) contract. It declares a single `log` method that receives one fully built [`LogData`](/api/log/contracts/type-aliases/logdata/) record, so your implementation only has to format and output it.

> [!NOTE]
>
> See the [`ILogAdapter`](/api/log/contracts/type-aliases/ilogadapter/) API docs for the contract type signature and method signatures, and [`LogData`](/api/log/contracts/type-aliases/logdata/) for the complete list of fields.

Adapters may throw. When `log` fails, the `Log` wraps the error in `UnableToLogError`, preserving the original error as the `cause`.

## Further information

For further information refer to [`eridu-tech/log`](/api/log/core/) API docs.
