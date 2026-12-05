---
"eridu-tech": minor
---

Expand the middleware contracts in `eridu-tech/middleware/contracts` with overloaded signatures, curried forms, and a plugin helper that can wrap every method at once.

- `Use` now has two overloads: `use(invocable, middlewares)` behaves as before, and the curried `use(middlewares)` returns a function that takes the invocable, so one middleware chain can be reused across several invocables.
- `WithPlugin` gains the matching curried form: `withPlugin(plugins)` returns `(instance: TInstance) => TInstance`, letting a set of plugins be defined once and applied to many instances. Plugins still run last-to-first.
- `Enhance` accepts a call without a field: `enhance(instance, middlewares)` wraps every method of the instance in place. Existing `enhance(instance, field, middlewares)` calls are unchanged.
- `PluginEnhance` mirrors that overload, so a plugin can call `enhance(middlewares)` to wrap every method of the instance it received.
- The `enhance` handed to plugins no longer requires the adapter as its first argument. `PluginArgs` exposes a pre-bound `enhance`, so plugins call `enhance(field, middlewares)` instead of `enhance(adapter, field, middlewares)`, and the copy being configured is implied.
- Wrapping every method only affects methods: non-function members, accessors and JS private (`#`) members are skipped, while static methods and methods inherited from parent classes are included.
- The copy that plugins enhance keeps the private (`#`) state of methods and accessors declared on the instance's own class, because they are rebound to the original instance. Inherited methods stay on the prototype chain, so an inherited method that relies on its declaring class's private state cannot run against that copy.
- The contracts that used a single call signature are now object types with one documented block per overload, so each form is described where it is used and the type-level JSDoc is much shorter.

## Before and after

### `PluginArgs`: an argument object, with `enhance` already bound to the adapter

**Before**

```ts
// Plugins received the instance, the unbound enhance utility and the class name
const plugin: PluginFn<MyService> = (instance, enhance) => {
    enhance(instance, "save", withLogging);
};
```

**After**

```ts
// Plugins receive an object; enhance already targets the copy being configured
const plugin: PluginFn<MyService> = ({ enhance }) => {
    enhance("save", withLogging);
    enhance(withLogging); // every method
};
```

### `use`: a curried middleware chain

**Before**

```ts
// The invocable had to be present when the chain was built
const load = use((id: string) => Promise.resolve(id), withLogging);
```

**After**

```ts
// Build the chain once and reuse it for any invocable of the same signature
const wrap = use<[id: string], Promise<string>>(withLogging);
const load = wrap((id: string) => Promise.resolve(id));
```

### `withPlugin`: curried plugins

**Before**

```ts
const configured = withPlugin(service, loggingPlugin);
```

**After**

```ts
// The type parameter is explicit because plugins are excluded from inference
const configure = withPlugin<MyService>(loggingPlugin);
const configured = configure(service);
```

### `enhance`: every method in a single call

**Before**

```ts
enhance(service, "save", withLogging);
enhance(service, "load", withLogging);
```

**After**

```ts
// Includes static methods and methods inherited from parent classes
enhance(service, withLogging);
```
