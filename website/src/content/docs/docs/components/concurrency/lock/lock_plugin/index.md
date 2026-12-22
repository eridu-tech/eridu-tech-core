---
title: "Lock Plugins"
description: "The Lock prefix plugin intercepts calls to a lock adapter and transparently prefixes all lock keys with a configurable string. This enables logical key..."
sidebar:
    label: "Plugins"
    order: 6
tags:
    - "lock"
    - "plugins"
seo:
    keywords:
        - "Lock"
        - "Plugins"
        - "withLockPrefix"
        - "withLockLogging"
---

## withLockPrefix plugin

The Lock prefix plugin intercepts calls to a lock adapter and transparently prefixes all lock keys with a configurable string. This enables logical key namespacing without modifying the adapter implementation.

### Use cases

- **Multi-tenant locking** — Prefix lock keys with a tenant identifier to prevent cross-tenant lock contention
- **Resource scoping** — Organize locks by resource type or module to avoid key collisions
- **Environment isolation** — Separate development, staging, and production lock state
- **Region isolation** — Prefix lock keys with a region identifier in multi-region deployments

### How it works

The `withLockPrefix` function returns a [`PluginFn`](/docs/components/foundation/middleware/) that calls `enhance` on each adapter method that accepts a lock key. When an enhanced method is invoked, the plugin intercepts the call, prepends the configured prefix to the key argument, and forwards the modified arguments to the original method.

The plugin prefixes keys for the following methods:

| Method         | Key argument           | Pattern        |
| -------------- | ---------------------- | -------------- |
| `acquire`      | First argument (`key`) | `prefix + key` |
| `forceRelease` | First argument (`key`) | `prefix + key` |
| `getState`     | First argument (`key`) | `prefix + key` |
| `refresh`      | First argument (`key`) | `prefix + key` |
| `release`      | First argument (`key`) | `prefix + key` |

### Usage

```ts file=./samples/with-lock-prefix.ts

```

### Before/after behavior

**Before** — Lock keys are used as-is:

```ts file=./samples/unprefixed-acquire.ts

```

**After** — Lock keys are automatically prefixed:

```ts file=./samples/prefixed-acquire.ts

```

> [!CAUTION]
>
> Because `withPlugin` uses `enhance` under the hood, the same edge case applies: if one enhanced method internally calls another enhanced method via `this`, the middleware will apply **twice**. Be mindful of inter-method calls when applying plugins that enhance multiple methods on the same instance.

> [!NOTE]
>
> For more information about the `withPlugin` function and applying plugins to adapters, see the [Middleware plugin](/docs/components/foundation/middleware/#plugin) documentation.

## withLockLogging plugin

The Lock logging plugin intercepts every call to a lock adapter and reports it to an `ILog`. Any lock backend becomes a source of observable events without changing the adapter implementation.

### Use cases

- **Production diagnostics** - See which lock keys are acquired, refreshed and released, and in what order
- **Contention analysis** - Correlate failed acquisitions with the keys that caused them
- **Auditing** - Keep a record of forced releases and state lookups

### How it works

The `withLockLogging` function returns a [`PluginFn`](/docs/components/foundation/middleware/) that calls `enhance` on every adapter method. It only uses the `debug` and `error` methods of the log, so any [`ILog`](/docs/components/observability/logger/logger_usage/) can be passed in.

A successful call logs a `debug` entry named `lock.<methodName> succeeded`, after merging the call arguments and the returned value into the metadata as `lock.args` and `lock.result`. A failed call logs an `error` entry named `lock.<methodName> failed` with the call arguments and the thrown value, then re-throws the error so the adapter keeps failing exactly as it did before. Every call also runs inside the `lock.adapter` scoped metadata, which holds the adapter class name, so entries from several adapters sharing one log stay distinguishable.

| Method         | Logged arguments |
| -------------- | ---------------- |
| `acquire`      | All arguments    |
| `forceRelease` | All arguments    |
| `getState`     | All arguments    |
| `refresh`      | All arguments    |
| `release`      | All arguments    |

### Usage

```ts file=./samples/with-lock-logging.ts

```

> [!NOTE]
>
> Arguments are forwarded to the log untouched. Use a log whose transport drops metadata when lock keys are considered sensitive.
