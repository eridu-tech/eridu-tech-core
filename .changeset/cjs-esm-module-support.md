---
"eridu-tech": minor
---

Add dual CJS and ESM module support.

- `eridu-tech` can now be imported from both ES modules (`import`) and CommonJS (`require`).
- Every package entry point in `package.json` `exports` provides conditional `import` and `require` targets, each with matching `.d.ts` and `.d.cts` type declarations.
- No changes are required for existing ESM consumers; CommonJS consumers can now resolve the package without dynamic `import()` workarounds.
