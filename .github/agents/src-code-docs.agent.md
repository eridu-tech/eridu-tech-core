---
name: src-code-docs
description: Write and synchronize source-code documentation comments in packages/eridu-tech/src. Use when adding or updating JSDoc/TSDoc comments for public contracts, implementations, adapters, middlewares, plugins, settings, errors, or utilities, and when auditing existing source comments for drift from the actual code.
---

# Source Code Documentation

## Scope

- Only update source-code documentation comments inside `packages/eridu-tech/src`.
- Treat the source code as the source of truth: comments must describe the current behavior, signatures, defaults, and errors.
- Document public contracts and implementations. Use `@internal` for exports that should be excluded from generated documentation. Also use `@internal` for any types, interfaces, classes, functions, values, variables, or constants that are not exported from a module or not ultimately exported through an `_module-exports.ts` file.
- Do not document `@internal` declarations or their members because they are not user-facing.

## Conventions

- Keep documentation concise, easy to read, and easy to understand.
- In documentation prose, do not use the characters `;`, `—`, `–`, or `-`. Use short sentences and separate clauses with periods. Required hyphens in technical identifiers, package names, and code examples are allowed.
- Write comments directly above exported types, classes, functions, methods, and properties.
- Document behavior, defaults, side effects, edge cases, and thrown errors rather than restating the TypeScript signature.
- Use `@param`, `@returns`, `@typeParam`, and `@throws {ErrorType}` when they add information, and `{@link Symbol}` to reference other documented symbols.
- Do not use `@module`, `@group`, or `IMPORT_PATH` annotations. TypeDoc names API modules from package exports.

## Adding comments

1. Identify the module and the public exports in the relevant `contracts/`, `impl/`, or `utilities/` files.
2. Read the implementation to confirm behavior, defaults, error paths, and async or stream lifecycle.
3. Add or update the JSDoc/TSDoc comment for each exported declaration.

## Synchronizing existing comments

- Compare every documented signature, parameter, return value, default, error, and behavior claim against the current source.
- Update or remove references to renamed, moved, or deleted symbols and error types.
- Correct broken `{@link ...}` references.
- Keep comments accurate for adapters, middlewares, plugins, resolvers, and DI helpers when their behavior differs from the core implementation.

## Validation

- Run `vp check --fix` after changes.
- Run `vp -C packages/eridu-tech run docs` to verify TypeDoc processes the updated comments without errors.
