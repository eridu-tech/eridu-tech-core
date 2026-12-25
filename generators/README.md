# Vite+ code generators

Local [Vite+ code generators](https://viteplus.dev/guide/create#code-generators) powered by
[Bingo](https://www.create.bingo/). They scaffold modules and components under
`packages/eridu-tech/src` following the layout in
[`.github/agents/module-structure.agent.md`](../.github/agents/module-structure.agent.md).

The generators are registered in `create.templates` in the root `vite.config.ts`.

## Generators

| Command              | Scaffolds                                                              |
| -------------------- | ---------------------------------------------------------------------- |
| `eridu-module`       | New module: `contracts/` and `impl/core/<component>/` with its exports |
| `eridu-contracts`    | `<name>.contract.ts`, `<name>.type.ts` in `contracts/`                 |
| `eridu-errors`       | `<name>.errors.ts` in `contracts/`                                     |
| `eridu-core`         | New `impl/core/<name>/` component                                      |
| `eridu-adapter`      | New `impl/adapters/<name>-adapter/` adapter                            |
| `eridu-middleware`   | New `impl/middlewares/<name>/` middleware                              |
| `eridu-plugin`       | New `impl/plugins/<name>/` plugin                                      |
| `eridu-test-utility` | New `impl/test-utilities/<name>.test-suite.ts`                         |

## Usage

Run interactively from the repository root:

```sh
vp create eridu-module
```

`vp create` asks where to add the new monorepo package first; choose `packages/` (the same
default as non-interactive runs). The generator writes into the existing `packages/eridu-tech`
package.

Or pass options after `--` for non-interactive runs:

```sh
vp create eridu-module --no-interactive -- --module payments
vp create eridu-contracts --no-interactive -- --module payments --name payment-refund
vp create eridu-errors --no-interactive -- --module payments --name payment-refund
vp create eridu-core --no-interactive -- --module payments --name payment-ledger
vp create eridu-adapter --no-interactive -- --module payments --name redis
vp create eridu-middleware --no-interactive -- --module payments --name with-payment-prefix
vp create eridu-plugin --no-interactive -- --module payments --name with-payment-jitter
vp create eridu-test-utility --no-interactive -- --module payments --name payment
```

Options:

- `--module <name>`: module folder name in `packages/eridu-tech/src` (kebab-case).
- `--name <name>`: component name (kebab-case). Defaults to `<module>`, or `with-<module>` for
  middleware and plugins. A trailing `-adapter` or `-test-suite` suffix is stripped.
- `--no-interactive`: skip the prompts.

Names are converted to kebab-case, so camelCase input such as `PaymentGateway` is accepted.

## What gets updated

Besides the new source files, a generator:

- appends the new export to the relevant `_module-exports.ts` file;
- adds missing subpath exports to `packages/eridu-tech/package.json`;
- registers the PascalCase module tag in `packages/eridu-tech/vitest.shims.ts` and
  `packages/eridu-tech/vite.config.ts`.

After generating, run:

```sh
vp -C packages/eridu-tech run module-exports-files-check
vp check
```

## Structure

- `generators/internal/src` contains the shared naming, file-merging, scaffold, template, and CLI
  code.
- `generators/eridu-*` are thin template packages, one per generator kind, with their own `bin`
  entry and `src/template.ts`.
- `generators/tsconfig.json` type-checks the generator sources without emitting output.

- `generators/vite.config.ts` configures the generator end-to-end tests, which use
  `bingo-testers`:

    ```sh
    vp -C generators test
    vpx tsc -p generators/tsconfig.json
    ```
