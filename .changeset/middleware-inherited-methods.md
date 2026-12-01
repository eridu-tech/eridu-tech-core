---
"eridu-tech": patch
---

Fix `enhance` and `withPlugin` so middleware also applies to methods inherited from parent classes.

- `enhance(instance, middlewares)` and `withPlugin(instance, plugins)` now wrap methods declared on parent class prototypes, not just the ones declared on the instance's own class.
- Enhancing a class (`enhance(Child, middlewares)` or `withPlugin(Child, plugins)`) now wraps the static methods declared on the parent class as well.
- JS private (`#`) members declared on the parent are still left untouched, because they are not reachable through reflection.
- Copying a class no longer exposes non-writable `Function.prototype` members such as `Symbol.hasInstance` as own properties, so wrapping inherited static methods completes instead of throwing a `TypeError`.
