---
title: "Invocable"
description: "An Invocable represents a callable entity, which can be either:"
sidebar:
    order: 6
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

An [`Invocable`](/api/utilities/core/type-aliases/invocable/) represents a callable entity, which can be either:

1. A function `InvocableFn`
2. An object with a specific invocation signature (`IInvocableObject`)

## Types

- [`Invocable`](/api/utilities/core/type-aliases/invocable/) - Union type of `InvocableFn` and `IInvocableObject`
- [`InvocableFn`](/api/utilities/core/type-aliases/invocablefn/) - Function signature
- [`IInvocableObject`](/api/utilities/core/type-aliases/iinvocableobject/) - Object with `invoke` method

## Function Invocable (`InvocableFn`)

Represents a standard function with typed parameters and return value.

> [!NOTE]
>
> See the [`InvocableFn`](/api/utilities/core/type-aliases/invocablefn/) API docs for the function type signature.

## Object Invocable (`IInvocableObject`)

An object that implements a callable contract through an invoke method. This pattern is especially useful for dependency injection (DI) integration, as most DI frameworks are adapted for class-based resolution.

> [!NOTE]
>
> See the [`IInvocableObject`](/api/utilities/core/type-aliases/iinvocableobject/) API docs for the contract type signature and method signature.

## Further information

For further information refer to [`eridu-tech/utilities`](/api/utilities/core/type-aliases/invocable/) API docs.
