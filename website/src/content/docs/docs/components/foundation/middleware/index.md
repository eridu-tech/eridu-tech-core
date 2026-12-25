---
title: "Middleware"
description: "The eridu-tech/middleware module provides a flexible middleware system for intercepting and composing function calls. It enables you to wrap functions w..."
sidebar:
    label: "Middleware"
    order: 3
tags:
    - "middleware-utilities"
seo:
    keywords:
        - "Middleware - Function Interception - Middleware Pipeline"
---

The `eridu-tech/middleware` module provides a flexible middleware system for intercepting and composing function calls. It enables you to wrap functions with pre-processing and post-processing logic, similar to middleware patterns found in web frameworks like Express.js.

## Middleware basics

### Creating a simple middleware

A middleware is a function that receives middleware arguments (containing the original arguments, a next function, and the name of the function) and returns the result:

```ts file=./samples/simple-middleware.ts

```

### Applying middleware to a function

Use the `use` function to apply one or more middlewares to a function:

```ts file=./samples/use-function.ts

```

### Curried form

Pass only the middlewares to get back a function that takes the invocable. The chain is built once and can be reused for any function with the same signature. The type parameters are passed explicitly because middlewares do not drive inference:

```ts file=./samples/use-curried.ts

```

### Applying multiple middlewares

You can apply multiple middlewares, which are executed in order of their priority:

```ts file=./samples/multiple-middlewares.ts

```

## Middleware types

### MiddlewareFn

A function that receives middleware arguments and returns a result:

> [!NOTE]
>
> See the [`MiddlewareFn`](/api/middleware/contracts/type-aliases/middlewarefn/) API docs for the function type signature.

### IMiddlewareObject

A middleware object with an optional priority property:

> [!NOTE]
>
> See the [`IMiddlewareObject`](/api/middleware/contracts/type-aliases/imiddlewareobject/) API docs for the contract type signature.

### MiddlewareArgs

The argument passed to each middleware:

> [!NOTE]
>
> See the [`MiddlewareArgs`](/api/middleware/contracts/type-aliases/middlewareargs/) API docs for the argument type signature.

### defineMiddleware

A helper function for defining middleware with accurate type inference. It ensures the provided handler conforms to the `MiddlewareFn` signature while preserving exact parameter and return types, without needing explicit generic annotations:

```ts file=./samples/define-middleware.ts

```

## Patterns

### Priority-based ordering

Set priority on middleware objects to control execution order (lower numbers execute first):

```ts file=./samples/priority-ordering.ts

```

### Async middleware

Middleware can be asynchronous:

```ts file=./samples/async-middleware.ts

```

### Short-circuiting middleware

Skip calling `next()` to bypass subsequent middleware and the original function:

```ts file=./samples/caching-middleware.ts

```

### Error handling middleware

Catch and handle errors in middleware:

```ts file=./samples/error-handling-middleware.ts

```

## Enhancing Methods with `enhance` {#enhance}

The `enhance` function provides a convenient way to apply middleware to methods of class instances, enabling interception and augmentation of method calls without manually wrapping each function.

### Usage Example

```ts file=./samples/enhance-greeter.ts

```

### Enhancing Object Literal Methods

You can enhance methods on plain object literals as well:

```ts file=./samples/enhance-object-literal.ts

```

### Enhancing Static Methods

Static methods on classes can also be enhanced:

```ts file=./samples/enhance-static.ts

```

### Enhancing Class Prototype Methods

You can enhance all instances of a class by enhancing its prototype:

```ts file=./samples/enhance-prototype.ts

```

### Enhancing Every Method

Omit the field to wrap every method of the object in place:

```ts file=./samples/enhance-all-methods.ts

```

Non-function members, accessors and JS private (`#`) members are skipped, so only real methods are wrapped.

### Enhancing Inherited and Static Methods

Wrapping every method walks the prototype chain, so methods and static methods inherited from a parent class are wrapped as well. JS private (`#`) members of the parent stay untouched:

```ts file=./samples/enhance-inherited.ts

```

### How it Works

- `enhance(instance, field, middlewares)` replaces the specified method on the object with a wrapped version that runs the provided middleware pipeline.
- `enhance(instance, middlewares)` wraps every method of the object at once, including static methods and methods inherited from parent classes.
- When a field is passed explicitly and the target property is not a function, a `TypeError` is thrown.
- Multiple middlewares can be provided (as an array or single value).

> [!CAUTION]
>
> Because `enhance` mutates the object **in-place**, when one enhanced method internally calls another enhanced method via `this`, the internal call goes through the already-enhanced wrapper again, causing the middleware to apply **twice**. Be mindful of inter-method calls when using `enhance` on multiple methods of the same instance.

This pattern is useful for adding cross-cutting concerns (logging, validation, authorization, etc.) to class methods in a reusable and declarative way.

## Applying Plugins with `withPlugin` {#plugin}

The `withPlugin` function provides a way to apply one or more plugins to a class instance or object literal, where each plugin can use the `enhance` function to wrap methods with middleware. This is useful for encapsulating cross-cutting concerns into reusable plugin units.

### Usage with Class Instances

```ts file=./samples/with-plugin-class.ts

```

### Usage with Object Literals

`withPlugin` also works with plain object literals:

```ts file=./samples/with-plugin-object-literal.ts

```

### Applying Multiple Plugins

You can apply multiple plugins at once by passing an array:

```ts file=./samples/with-plugin-multiple.ts

```

### Object-based Plugins

For plugins with state or configuration, use the object form:

```ts file=./samples/with-plugin-object-based.ts

```

### Curried form

Pass only the plugins to get back a function that takes the instance, so one plugin configuration can be reused across instances. The type parameter is passed explicitly because plugins do not drive inference:

```ts file=./samples/with-plugin-curried.ts

```

### Plugin arguments

Every plugin receives a single `PluginArgs` object containing the [`enhance`](#enhance) utility, the `instance` copy being configured, and the `className` of the configured class. Pass the `instance` copy to `enhance`: `enhance(instance, field, middlewares)` wraps one method, while `enhance(instance, middlewares)` wraps every method.

> [!NOTE]
>
> See the [`PluginArgs`](/api/middleware/contracts/type-aliases/pluginargs/) API docs for the argument type signature and field descriptions.

### How it Works

- `withPlugin` **always** creates a copy of the target (whether a class instance or object literal), preserving the original unchanged.
- Plugins run last-to-first, so the first listed plugin wraps the outermost layer. Each plugin receives a single argument object with `enhance`, `instance` (the copy being configured) and `className`.
- Plugins pass the copy to `enhance`: `enhance(instance, field, middlewares)` wraps one method, and `enhance(instance, middlewares)` wraps every method.
- The copy keeps the private (`#`) state of methods and accessors declared on the instance's own class, because they are rebound to the original instance. Members inherited from a parent class stay on the prototype chain, so an inherited method that relies on its declaring class's private (`#`) state cannot run against the copy — call `enhance` on the original instance in that case.
- The copy does not expose non-writable `Function.prototype` members such as `Symbol.hasInstance` as own properties, so wrapping inherited static methods completes normally.
- The enhanced copy is returned, leaving the original untouched.
- Because every method is discovered through the prototype chain, methods and static methods inherited from parent classes are wrapped too.

> [!CAUTION]
>
> Because `withPlugin` uses `enhance` under the hood, the same edge case applies: if one enhanced method internally calls another enhanced method via `this`, the middleware will apply **twice**. Be mindful of inter-method calls when applying plugins that enhance multiple methods on the same instance.

> [!NOTE]
>
> This pattern is ideal for building reusable feature packs (logging, monitoring) that can be composed and applied to any class instance or object literal.

## Hooks

The `withBeforeHook`, `withAfterHook` and `withOnError` middlewares run a callback at the three points of interest of a function call — before it runs, after it resolves and when it throws — so that common logic does not have to be written as a full middleware. Each one accepts a callback (a function or an invocable object) and always awaits it.

### withBeforeHook

Runs a `BeforeHook` before the wrapped function and lets it replace the arguments by returning a new argument tuple, while returning nothing keeps the original arguments. The hook may be async and is always awaited.

The synchronous counterpart is `withBeforeHookSync`, which takes a hook that must be synchronous and always applies the tuple it returns.

```ts file=./samples/with-before-hook.ts

```

### withAfterHook

Runs an `AfterHook` after the wrapped function resolves successfully, receiving the arguments and the result, and can replace the result by returning a value, while returning nothing keeps the original result. The hook may be async and is always awaited.

The synchronous counterpart is `withAfterHookSync`, which takes a hook that must be synchronous and can still replace the result.

```ts file=./samples/with-after-hook.ts

```

### withOnError

Runs an `OnErrorHook` when the wrapped function throws, receiving the arguments and the error for side effects only, because the error is always re-thrown unchanged. The hook may be async and is awaited before the error propagates.

The synchronous counterpart is `withOnErrorSync`, which takes a hook that must be synchronous and is always invoked before the error is re-thrown.

```ts file=./samples/with-on-error-hook.ts

```

## Further information

For further information refer to [`eridu-tech/middleware`](/api/middleware/core/) API docs.
