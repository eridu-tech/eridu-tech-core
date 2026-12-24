---
name: shared-utilities
description: Placement rules for shared utilities. Use when adding utility classes, functions, methods, objects, or types that are or will be shared between modules or components.
---

# Shared utilities

- New utility classes, functions, methods, objects, or types that are shared—or will be shared—between different modules or components belong in `packages/eridu-tech/src/utilities`.
- Utilities may rely on interfaces/types from external packages, but must not rely on external package implementation code.
- Keep module-specific helpers inside that module; only place genuinely reusable/shareable utilities in `src/utilities`.
- Redis utilities belong in `packages/eridu-tech/src/redis-utilities`.
- If there are component-wide utilities for a specific infrastructure (for example Kysely or MongoDB), create a dedicated module similar to `packages/eridu-tech/src/redis-utilities`, named `packages/eridu-tech/src/<infra>-utilities` (for example `kysely-utilities`, `mongodb-utilities`).
