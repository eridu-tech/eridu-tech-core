---
"eridu-tech": patch
---

Middleware registered inside a route group no longer applies to routes registered afterwards.

- `IHttpRouter.group()` passes its middleware list to the group, and `use()` mutated that shared list. Middleware added inside a group such as `/admin` therefore also ran for later endpoints on the parent router and for later sibling groups.
- `use()` now stores a new list instead of pushing into the existing one, so a group's middleware stays confined to that group while still inheriting the middleware the parent registered before the group.
