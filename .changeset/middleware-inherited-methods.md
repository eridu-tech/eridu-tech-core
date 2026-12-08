---
"eridu-tech": patch
---

Fix `enhance` and `withPlugin` so middleware also applies to methods inherited from parent classes.

- `enhance(instance, middlewares)` and `withPlugin(instance, plugins)` now wrap methods declared on parent class prototypes, not just the ones declared on the instance's own class.
- Enhancing a class (`enhance(Child, middlewares)` or `withPlugin(Child, plugins)`) now wraps the static methods declared on the parent class as well.
- `withPlugin` rebinds the instance's own methods and accessors, plus the ones declared on the class prototype, to the original instance, so JS private (`#`) members stay usable on the copy. Members inherited from parent classes stay on the prototype chain instead of being rebound.
- An inherited method that depends on a private (`#`) member of its declaring class therefore cannot run against the copy `withPlugin` returns; call `enhance` on the instance itself, where the receiver is the original, to wrap that method.
- The copy `withPlugin` returns no longer exposes non-writable `Function.prototype` members such as `Symbol.hasInstance` as own properties, so wrapping inherited static methods completes instead of throwing a `TypeError`.

```ts
class BaseRepository {
    save(): void {}
}

class UserRepository extends BaseRepository {
    load(): void {}
}

const repository = enhance(new UserRepository(), withLogging);

repository.load(); // wrapped
repository.save(); // wrapped too — declared on the parent class prototype
```
