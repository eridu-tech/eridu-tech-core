---
title: "Creating HttpRouter adapters"
description: "HttpRouter relies on the Hono router adapter interface for URL pattern matching and request dispatching. It does not ship with a built-in router. Instea..."
sidebar:
    label: "Creating adapters"
    order: 3
tags:
    - "httprouter"
    - "creating-adapters"
seo:
    keywords:
        - "HttpRouter"
        - "Creating adapters"
---

`HttpRouter` relies on the **Hono router adapter interface** for URL pattern matching and request dispatching. It does **not** ship with a built-in router. Instead, you supply a Hono `Router` instance that satisfies the adapter interface.

## Implementing your custom Router adapter

In order to create an adapter you need to implement the [`Router`](https://github.com/honojs/hono/blob/main/src/router.ts) contract from Hono.

> [!NOTE]
>
> See the [Hono `Router` contract](https://github.com/honojs/hono/blob/main/src/router.ts) for the interface type signature and its members.

## Further information

For further information refer to:

- [Hono GitHub repository](https://github.com/honojs/hono): source code for the Hono framework, including the router adapters (`hono/router`).
- [Hono Routing official documentation](https://hono.dev/docs/concepts/routers): guide to Hono's routing system, including path patterns, route grouping, and router selection.
