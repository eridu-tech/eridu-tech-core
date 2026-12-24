---
name: module-structure
description: Module layout conventions for packages/eridu-tech/src. Use when creating, moving, or organizing module files, folders, exports, contracts, implementations, adapters, middlewares, plugins, or test utilities.
---

# Module Structure

Every module under `packages/eridu-tech/src/<module>/` must follow the same folder layout.

## Allowed structure

```text
packages/eridu-tech/src/<module>/
├── contracts/                          # optional
│   ├── <name>.contract.ts
│   ├── <name>.type.ts
│   ├── <name>.errors.ts
│   └── _module-exports.ts
└── impl/                               # required
    ├── core/                           # implementation category
    │   ├── <component>/
    │   │   ├── <component>.ts
    │   │   ├── <component>.test.ts
    │   │   └── _module.ts
    │   └── _module-exports.ts
    ├── adapters/                       # optional
    │   └── <name>-adapter/
    │       ├── <name>.adapter.ts
    │       ├── <name>.adapter.test.ts
    │       └── _module-exports.ts
    ├── middlewares/                    # optional
    │   ├── <middleware>/
    │   │   ├── <middleware>.ts
    │   │   ├── <middleware>.test.ts
    │   │   └── _module.ts
    │   └── _module-exports.ts
    ├── plugins/                        # optional
    │   ├── <plugin>/
    │   │   ├── <plugin>.ts
    │   │   ├── <plugin>.test.ts
    │   │   └── _module.ts
    │   └── _module-exports.ts
    └── test-utilities/                 # optional
        ├── <name>.test-suite.ts
        └── _module-exports.ts
```

Rules:

- `impl/` is required for every module, and at least one of its allowed subfolders (`core`, `adapters`, `middlewares`, `plugins`, or `test-utilities`) must be defined.
- Modules with module-owned logic use `impl/core`. Modules whose implementations are exclusively technology-specific integrations may use only `impl/adapters` (for example `codec` and `infra`).
- Only the folders shown above are allowed. Do not put source files directly under `<module>/` or directly under `impl/`.
- Tests live next to the file they test.
- Every publicly reachable `_module-exports.ts` file must be listed in `packages/eridu-tech/package.json` under `exports`.

## `_module.ts` vs `_module-exports.ts`

- `_module.ts` is the **internal** entry file. It marks a module boundary for use inside the package and is not exposed publicly.
    - Use it for child components inside `impl/core`, `impl/middlewares`, and `impl/plugins`.
    - Do not add `_module.ts` files to `packages/eridu-tech/package.json` `exports`.
    - Examples: `impl/core/cache/_module.ts`, `impl/middlewares/with-logging-factory/_module.ts`.
- `_module-exports.ts` is the **external/public** entry file. It is the public boundary of a module or adapter.
    - Required at `contracts/_module-exports.ts` when a `contracts/` folder is publicly exported.
    - Use `impl/core/_module-exports.ts` as the public core entry when the module exports core functionality; internal-only core modules use `impl/core/_module.ts`.
    - Use `impl/middlewares/_module-exports.ts`, `impl/plugins/_module-exports.ts`, and `impl/test-utilities/_module-exports.ts` when those groups are publicly exported.
    - Required inside every adapter folder: `impl/adapters/<name>-adapter/_module-exports.ts`.
    - Every public `_module-exports.ts` file must be listed in `packages/eridu-tech/package.json` under `exports`.

## Import rules

- Other modules and package consumers must import only from the outermost public `_module-exports.ts` file (through the package export path), never from deep implementation files.
- Code inside the same module must import through the outermost `_module.ts` boundary for internal components or through the module's `_module-exports.ts` file.
- Never import from a child implementation file directly when a `_module.ts` or `_module-exports.ts` boundary exists for it.
- Example cross-module imports:
    - `@/cache/contracts/_module-exports.js`
    - `@/cache/impl/core/_module-exports.js`
    - `@/cache/impl/adapters/memory-cache-adapter/_module-exports.js`
- Example internal imports:
    - `@/cache/impl/core/cache/_module.js`
    - `@/cache/impl/middlewares/with-cache-factory/_module.js`

## Folder purposes

### `/contracts`

Public contracts and shared type definitions for the module: interfaces, contract types, error classes, and constants. Contains no implementation logic. Exposed publicly through `contracts/_module-exports.ts`. Other modules import contracts from this entry point.

### `/impl/core`

The module's primary runtime implementation and orchestration: core services, factories, resolvers, providers, and shared internal helpers. Child components expose internal `_module.ts` entries, aggregated by `impl/core/_module-exports.ts` for the module's public core API.

### `/impl/adapters`

Technology- or storage-specific implementations of the module's contracts (for example Redis, MongoDB, Postgres, Kysely, memory, no-op, S3, FTP, SFTP, filesystem). Each adapter is an independently exportable subpath with its own `_module-exports.ts`. Naming convention: folder `*-adapter`, implementation file `*.adapter.ts` (for example `cache/impl/adapters/memory-cache-adapter/memory-cache.adapter.ts`). There is no aggregate `impl/adapters/_module-exports.ts`; each adapter is exported separately in `package.json`.

### `/impl/middlewares`

Composable middleware/decorator factories that wrap or extend `impl/core` services (for example logging, validation, metadata, error wrapping). Each middleware has its own internal `_module.ts`; the group is exposed through `impl/middlewares/_module-exports.ts`.

### `/impl/plugins`

Plugin factories and extension helpers that augment core behavior through hooks or configuration (for example prefixing, logging, listener tracking). Each plugin has its own internal `_module.ts`; the group is exposed through `impl/plugins/_module-exports.ts`.

### `/impl/test-utilities`

Reusable test suites, factories, and helpers for testing the module's contracts and adapters. Exposed through `impl/test-utilities/_module-exports.ts` for use by module tests and package consumers.

## Scaffolding

Use the Vite+ code generators registered in the root `vite.config.ts` instead of creating the
folders by hand (see [`generators/README.md`](../../generators/README.md)):

| Command              | Scaffolds                                                                  |
| -------------------- | -------------------------------------------------------------------------- |
| `eridu-module`       | New module: `contracts/` and `impl/core/<component>/` with its exports     |
| `eridu-contracts`    | `<name>.contract.ts`, `<name>.type.ts`, `<name>.errors.ts` in `contracts/` |
| `eridu-core`         | New `impl/core/<name>/` component                                          |
| `eridu-adapter`      | New `impl/adapters/<name>-adapter/` adapter                                |
| `eridu-middleware`   | New `impl/middlewares/<name>/` middleware                                  |
| `eridu-plugin`       | New `impl/plugins/<name>/` plugin                                          |
| `eridu-test-utility` | New `impl/test-utilities/<name>.test-suite.ts`                             |

```sh
vp create eridu-module --no-interactive -- --module payments
vp create eridu-adapter --no-interactive -- --module payments --name redis
```

The generators create the files, update the relevant `_module-exports.ts` and `package.json`
exports, and register the module tag in `vitest.shims.ts` and `vite.config.ts`.

## Validation

After changing module structure or exports, run from the repository root:

```sh
vp -C packages/eridu-tech run module-exports-files-check
vp -C packages/eridu-tech run package-json-exports-check
```
