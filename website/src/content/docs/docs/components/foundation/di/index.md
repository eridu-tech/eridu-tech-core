---
title: "DI Container usage"
description: "The eridu-tech/di component provides an Inversion of Control (IoC) container for managing service registrations, dependency resolution, and object lifet..."
sidebar:
    label: "DI Container"
    order: 8
tags:
    - "di"
    - "usage"
    - "container"
    - "dependency-injection"
seo:
    keywords:
        - "DI"
        - "Usage"
        - "Container"
        - "Dependency Injection"
---

The `eridu-tech/di` component provides an Inversion of Control (IoC) container for managing service registrations and dependency resolution.

### Initial Configuration

To begin using the DI container, create a `Container` instance and provide an `IContainerAdapter`. The initial configuration below uses the eager adapter and registers the [`ExecutionContext`](/docs/components/foundation/execution_context/execution_context_usage/) through `executionContextProvider`:

```ts file=./samples/container.ts

```

## DI Basics

### Overview

The container follows a strict lifecycle.

#### Register Services and Container Hooks

Register your services by defining their dependencies and service factories or values. Register hooks that will run after container initialization or before de-initialization. All registrations must occur before initialization. The following methods are used to register services: [`registerFactory`](#register_factory), [`registerValue`](#register_value), [`alias`](#register_alias), and [`registerProvider`](#providers). The following are used to register container hooks: [`onAfterInit`](#container_hooks) and [`onBeforeDeInit`](#container_hooks).

> [!NOTE]
>
> Container hooks and `fork()` must be called before the container is initialized. Calling `onAfterInit()`, `onBeforeDeInit()`, or `fork()` after `init()` throws [`LateRegistrationDiError`](#late_registration_di_error).

#### Initialize and Activate the Container

Call `init()` to prepare the container. The method `init()` builds all registered services and awaits all registered initialization hooks.

> [!NOTE]
>
> The current implementation of `IContainer` is _**eager**_. The container instantiates all services ahead of time rather than lazily upon first resolution, and it validates the dependency graph when `init()` is called.

#### Use the Container

Resolve service instances. The following methods are used to resolve services: [`resolve`](#resolve), [`resolveOr`](#resolve_or), [`resolveOrFail`](#resolve_or_fail). The following method is used to check if a service is resolvable: [`has`](#has).

> [!NOTE]
>
> Resolve services after `container.init()` has completed and before `container.deInit()`. `resolve()` returns `null` for a service that has not been built or is not registered.

#### De-Initialize the Container

Call `deInit()` to tear down the container. The method `deInit()` awaits all registered de-initialization hooks and clears all registrations and built services.

### Tokens

A **token** is the key that identifies a service in the container. It is used both to **register** a service and to **resolve** it later. Create a token with `diToken<TService>(label)`. The label is used in error messages, and the type parameter is used only for static inference. Use `optionalDiToken(token)` to create an optional dependency token that may resolve to `null`.

#### Typed tokens

Example of a token created with `diToken`:

```ts file=./samples/generic-token.ts

```

The `Database` service interface:

```ts file=./samples/idatabase.ts

```

#### Class-typed tokens

A class can be used as the type parameter of a token:

```ts file=./samples/class-constructor-token.ts

```

The `Database` class:

```ts file=./samples/database.ts

```

### Service lifetime

Every service registered in the container has a **singleton** lifetime. The eager adapter builds every registered service during `init()` and returns the same instance from every resolve call. Services are discarded when `deInit()` clears the container.

### Registration

The container provides the following registration methods:

- **`registerFactory`** — Registers a service using a factory function or object that builds the instance.
- **`registerValue`** — Registers a pre-constructed value or constant.
- **`alias`** — Registers an additional token for an existing service, so both tokens resolve the same instance.
- **`registerProvider`** — Registers the services of a provider factory or provider function and returns their tokens.

#### `registerFactory` {#register_factory}

Use `registerFactory()` to register a service using a factory. The `factory` is an [`invocable`](/docs/components/utilities/invocable/) that receives a record of resolved dependencies and returns the service instance. The factory may return a `Promise`; container lifecycle listeners await promise-valued dependencies before receiving them. To use the [`execution context`](/docs/components/foundation/execution_context/execution_context_usage/), inject its token as a dependency.

Registrations can enhance the instance they produce through the optional `enhance` callback. Hooks and injected dependencies see the enhanced instance. The curried `withPlugin(plugins)` and `use(middlewares)` forms both return the `(instance) => instance` shape that `enhance` expects.

`registerFactory()` returns the new `DiToken` for the service.

> [!NOTE]
>
> See the [`registerFactory`](/api/di/core/classes/container/#registerfactory) API docs and [`RegisterFactorySettings`](/api/di/contracts/type-aliases/registerfactorysettings/) for the settings type signature, fields, defaults, and lifecycle listeners.

Here is a simple example of `registerFactory()` with no dependencies:

```ts file=./samples/register-factory-no-dependencies.ts

```

The `UserProvider` service used below depends on the `Database` service:

```ts file=./samples/user-provider.ts

```

Here is a simple example of `registerFactory()` with one dependency:

```ts file=./samples/register-factory-with-dependency.ts

```

The `REQUEST_ID` token:

```ts file=./samples/request-id.ts

```

Here is an example of a service that injects the `executionContext` and reads a value from it when used:

```ts file=./samples/register-factory-execution-context.ts

```

Here is an example of a service factory defined as an object with an `invoke` method.

```ts file=./samples/service-factory-object-invoke.ts

```

Registrations can enhance the instance they produce. The curried `withPlugin(plugins)` and `use(middlewares)` forms both return the `(instance) => instance` shape that `enhance` expects:

```ts file=./samples/enhance-registration.ts

```

#### `registerValue` {#register_value}

The `CONFIG` token:

```ts file=./samples/app-config.ts

```

Use `registerValue()` to register values as singletons.

```ts file=./samples/register-value.ts

```

`registerValue()` accepts a label, a value, optional service lifecycle listeners, and the optional `enhance` callback. The `enhance` setting is shared with `registerFactory()`.

> [!NOTE]
>
> See the [`registerValue`](/api/di/core/classes/container/#registervalue) API docs and [`RegisterValueSettings`](/api/di/contracts/type-aliases/registervaluesettings/) for the settings type signature, fields, defaults, and lifecycle listeners.

#### Grouping Registrations {#grouping_registrations}

Group related registrations into a reusable function that receives an `IServiceRegister` and calls its registration methods. The container itself implements `IServiceRegister`, so it can be passed directly.

The `Log` services:

```ts file=./samples/log.ts

```

```ts file=./samples/register-provider.ts

```

> [!TIP]
>
> Grouping registrations into dedicated functions or provider factories keeps each group focused on a single concern.

#### Provider functions and provider factories {#providers}

A **provider factory** registers related services and returns their tokens. It receives a `ProviderFactoryRegister` that combines service registration, nested provider registration, and container listener registration, so providers can register services, further providers, and lifecycle hooks.

Use `defineProviderFactory()` from `eridu-tech/di/contracts` to type inline provider factories while preserving their exported token types. Call `container.registerProvider()` to run a provider and receive the tokens it returns.

> [!NOTE]
>
> See the [`defineProviderFactory`](/api/di/contracts/functions/defineproviderfactory/), [`ProviderFactory`](/api/di/contracts/type-aliases/providerfactory/), [`ProviderFactoryRegister`](/api/di/contracts/type-aliases/providerfactoryregister/), and [`registerProvider`](/api/di/core/classes/container/#registerprovider) API docs for their signatures.

Provider functions are exported for all built-in implementations from their module entrypoints. Examples relevant to these foundation components:

- [`executionContextProvider`](/api/execution-context/core/functions/executioncontextprovider/) — from `eridu-tech/execution-context/execution-context-provider` (and `eridu-tech/execution-context`); registers an `ExecutionContext` under the `executionContext` token.
- [`superJsonSerdeProvider`](/api/serde/super-json-serde-adapter/functions/superjsonserdeprovider/) — from `eridu-tech/serde/super-json-serde-adapter`; registers a `SuperJsonSerdeAdapter` under the `superJsonSerde` token.
- [`noOpSerdeProvider`](/api/serde/no-op-serde-adapter/functions/noopserdeprovider/) — from `eridu-tech/serde/no-op-serde-adapter`; registers a `NoOpSerdeAdapter` under the `noOpSerde` token.

Provider settings usually accept the tokens a provider depends on and an optional `enhance` callback. Resolver providers (for example `cacheResolverProvider`) register resolver contracts that extend their target contract, such as `ICacheResolver` extending `ICache`; resolver classes implement the target contract methods by delegating to `use()`, so a resolved resolver can be used directly as the resolved cache, factory, log, or file storage.

```ts file=./samples/provider-function.ts

```

#### `alias` {#register_alias}

Use `alias()` to expose an existing service under an additional token. It takes a `label` for the alias and the `service` token of the already-registered service, and returns the new alias token. Resolving the alias resolves the same instance as its target, so `enhance` applied to the target is reflected through the alias:

```ts file=./samples/register-alias.ts

```

### Resolving a Service

There are three methods for resolving a service, and one method for checking whether a service can be resolved.

> [!NOTE]
>
> Before resolving any service, the container **must be initialized** by calling and awaiting `init()`.

#### `resolve`

Returns the service if found, `null` otherwise:

```ts file=./samples/resolve.ts

```

#### `resolveOr` {#resolve_or}

Returns the service if found, otherwise returns the provided default value. The default may be a value or a lazy factory function:

```ts file=./samples/resolve-or.ts

```

#### `resolveOrFail` {#resolve_or_fail}

Returns the service if found, otherwise throws `ServiceNotFoundDiError`:

```ts file=./samples/resolve-or-fail.ts

```

#### `has`

Returns `true` if the token can be resolved, or `false` otherwise.

```ts file=./samples/has.ts

```

> [!NOTE]
>
> The method `has()` checks whether a service **can be resolved**, not whether a token is registered.

### Execution context values in services

Services can inject the `executionContext` token registered by `executionContextProvider` and read per-request values from it when the service is used. Because services are singletons built during `init()`, set request-scoped values inside `executionContext.run()` and read them at call time:

```ts file=./samples/dynamic-value-set.ts

```

The `RequestHandler`:

```ts file=./samples/request-handler.ts

```

### Dependency graph

The container resolves a service's `deps` tokens before building the service. During `init()`, the eager adapter builds services in dependency order and throws `ValidationDiError` when a cycle is detected. A missing required dependency fails initialization.

Use `optionalDiToken(token)` to make a dependency optional. The returned token keeps the same `contextKey` and resolves `null` when no service is registered for it, while accepting the registered value when one exists:

```ts file=./samples/optional-dependency.ts

```

### Container Hooks {#container_hooks}

You can register multiple initialization hooks by calling `onAfterInit()` multiple times, and multiple de-initialization hooks by calling `onBeforeDeInit()` multiple times. Initialization hooks run when `container.init()` is called, while de-initialization hooks run when `container.deInit()` is called. Each method accepts one listener or an array of listeners, and listeners may be async.

Both `onAfterInit()` and `onBeforeDeInit()` accept an optional record that maps argument names to **tokens**. The container resolves those tokens (awaiting promise values) before the listener runs and passes the resolved values to it. When no record is passed, the listener receives no arguments.

> [!NOTE]
>
> Hooks must be registered before `container.init()` is called. Calling `onAfterInit()` or `onBeforeDeInit()` after `container.init()` throws [`LateRegistrationDiError`](#late_registration_di_error).

```ts file=./samples/container-hooks.ts

```

#### Service lifecycle hooks {#service_hooks}

`registerFactory()` and `registerValue()` settings also accept optional `onAfterInit` and `onBeforeDeInit` listeners (one callback or an array). They receive the resolved service instance; `onAfterInit` runs after container initialization and `onBeforeDeInit` runs before de-initialization. Hooks see the instance produced by a registration's `enhance` callback.

```ts file=./samples/service-hooks.ts

```

### Overriding Registrations {#overriding_registrations}

To replace a registered service factory, use `overrideFactory()`; to replace a registered value, use `overrideValue()`. Both accept the `token` of the target registration plus the same factory or value settings, including `deps`, `enhance`, `onAfterInit`, and `onBeforeDeInit`.

> [!TIP]
>
> We recommend using overrides only during testing, not in production code. Overriding is useful for mocking services or swapping implementations. For example, replacing a real database with an in-memory adapter.

> [!NOTE]
>
> Call `overrideFactory()` or `overrideValue()` before `container.init()` so the eager container builds the overridden registration.

```ts file=./samples/override-registrations.ts

```

### Forbidding Tokens {#forbidding_tokens}

`forbid(tokens)` marks one or more tokens as forbidden. Resolving a forbidden token or building a service that depends on one throws `ForbiddenDepDiError`, and lifecycle listeners whose dependencies include a forbidden token are skipped. This is test tooling for asserting that code does not use or depend on specific services.

```ts file=./samples/error-can-not-register-service.ts

```

### Forking a Container {#forking_a_container}

The `fork()` method creates a child container that inherits all registrations, overrides, lifecycle listeners, and forbidden tokens from the parent at the moment of forking. After that, the two containers are fully isolated: registering or overriding services in the child does not affect the parent, and registering or overriding services in the parent does not affect the child.

> [!TIP]
>
> We recommend using forking only during testing. It is useful for testing different adapters by having one common base container and a fork for each adapter.

> [!NOTE]
>
> Forking is forbidden after the container is initialized. Calling `fork()` after `container.init()` throws [`LateRegistrationDiError`](#late_registration_di_error).

```ts file=./samples/fork-container.ts

```

### Errors

DI errors are exported from `eridu-tech/di/contracts`. Use `isDiError(value)` to check whether a value is one of them; `DI_ERRORS` and `AllDiErrors` expose the error set.

- [`ServiceNotFoundDiError`](#service_not_found_di_error) — thrown when a service is not registered.
- [`LateRegistrationDiError`](#late_registration_di_error) — thrown when lifecycle listener registration or `fork()` is called after initialization.
- [`ForbiddenDepDiError`](#forbidden_dep_di_error) — thrown when a forbidden token is resolved or depended on.
- [`ValidationDiError`](#validation_di_error) — thrown when validation fails, such as a dependency cycle during `init()`.

#### `ServiceNotFoundDiError` {#service_not_found_di_error}

Thrown when a required service is not registered, for example by `resolveOrFail()` or when resolving a listener dependency. It exposes the unresolved `token`.

Here is an example where `ServiceNotFoundDiError` is thrown.

```ts file=./samples/error-can-not-resolve-service.ts

```

#### `LateRegistrationDiError` {#late_registration_di_error}

Thrown when lifecycle listener registration (`onAfterInit()`, `onBeforeDeInit()`) or `fork()` is called after the container has been initialized. It exposes the `method` that was called too late.

Here is an example where `LateRegistrationDiError` is thrown.

```ts file=./samples/error-can-not-override-service.ts

```

#### `ForbiddenDepDiError` {#forbidden_dep_di_error}

Thrown when resolving a token marked with `forbid()` or when creating a service that depends on a forbidden token. It exposes the forbidden `token`.

#### `ValidationDiError` {#validation_di_error}

Thrown when container validation fails, for example when the eager adapter detects a dependency cycle while building services during `init()`.

Here is an example where `ValidationDiError` is thrown.

```ts file=./samples/error-invalid-graph.ts

```

## Patterns

### Separating Registration and Resolution Concerns

The container exposes several contracts that separate concerns for different use cases:

- [`IServiceRegister`](/api/di/contracts/type-aliases/iserviceregister/) — for **registering** services ([`registerFactory`](#register_factory), [`registerValue`](#register_value), [`alias`](#register_alias)).
- [`IProviderRegister`](/api/di/contracts/type-aliases/iproviderregister/) — for **registering** provider factories and provider functions ([`registerProvider`](#providers)).
- [`IServiceResolver`](/api/di/contracts/type-aliases/iserviceresolver/) — for **resolving** services ([`resolve`](#resolve), [`resolveOr`](#resolve_or), [`resolveOrFail`](#resolve_or_fail), [`has`](#has)).
- [`IServiceOverrider`](/api/di/contracts/type-aliases/iserviceoverrider/) — for **overriding** registrations and forbidding tokens ([`overrideFactory`](#overriding_registrations), [`overrideValue`](#overriding_registrations), [`forbid`](#forbidding_tokens)), useful for testing.
- [`IContainerListeners`](/api/di/contracts/type-aliases/icontainerlisteners/) — for **container lifecycle listeners** ([`onAfterInit`](#container_hooks), [`onBeforeDeInit`](#container_hooks)).
- [`IContainerFork`](/api/di/contracts/type-aliases/icontainerfork/) — for **forking** a child container ([`fork`](#forking_a_container)), useful for testing.
- [`IContainer`](/api/di/contracts/type-aliases/icontainer/) — combines all of the above with asynchronous `init()` and `deInit()`.

> [!NOTE]
>
> See the API docs linked above for the complete method signatures of each contract.

### Related contracts and types

- [`DiToken`](/api/di/contracts/type-aliases/ditoken/), [`diToken`](/api/di/contracts/functions/ditoken/), [`optionalDiToken`](/api/di/contracts/functions/optionalditoken/) — typed service tokens and optional dependency tokens.
- [`ServiceFactory`](/api/di/contracts/type-aliases/servicefactory/), [`IServiceFactoryObject`](/api/di/contracts/type-aliases/iservicefactoryobject/), [`ServiceFactoryFn`](/api/di/contracts/type-aliases/servicefactoryfn/) — function and object service factories.
- [`ProviderFactory`](/api/di/contracts/type-aliases/providerfactory/), [`ProviderFactoryFn`](/api/di/contracts/type-aliases/providerfactoryfn/), [`IProviderFactoryObject`](/api/di/contracts/type-aliases/iproviderfactoryobject/), [`ProviderFactoryRegister`](/api/di/contracts/type-aliases/providerfactoryregister/), [`defineProviderFactory`](/api/di/contracts/functions/defineproviderfactory/) — provider factories and their registration API.
- [`ServiceEnhancer`](/api/di/contracts/type-aliases/serviceenhancer/), [`EnhancerSetting`](/api/di/contracts/type-aliases/enhancersetting/) — the `enhance` callback shape accepted by registrations and providers.
- [`ServiceListeners`](/api/di/contracts/type-aliases/servicelisteners/), [`ServiceListener`](/api/di/contracts/type-aliases/servicelistener/) — service-level `onAfterInit` and `onBeforeDeInit` listeners.
- [`IContainerAdapter`](/api/di/contracts/type-aliases/icontaineradapter/), [`IServiceRegisterAdapter`](/api/di/contracts/type-aliases/iserviceregisteradapter/), [`IServiceResolverAdapter`](/api/di/contracts/type-aliases/iserviceresolveradapter/), [`RegisterFactoryAdapterSettings`](/api/di/contracts/type-aliases/registerfactoryadaptersettings/) — the adapter contract used by `Container`.

## Further information

For further information refer to [`di`](/api/di/) API docs.
