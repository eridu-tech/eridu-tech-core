---
name: changesets
description: Changesets workflow for versioning and changelog entries. Use when adding release notes, declaring version bumps, or working with .changeset files.
---

# Changesets

This repository uses [`@changesets/cli`](https://github.com/changesets/changesets) changeset files in [`.changeset`](../../.changeset) to describe release notes and version bumps. Changesets are independent of commit messages: [`.cz-config.cjs`](../../.cz-config.cjs) only controls Commitizen commit prompts (see [`commit-guide.md`](./commit-guide.md)) and is not read by Changesets.

## When to add a changeset

Add a changeset in the same PR as any user-facing change to `packages/eridu-tech`:

- new features or enhancements
- bug fixes
- breaking changes
- dependency updates that affect consumers

Changes limited to CI, tooling, documentation, tests, or `website` do not need a changeset.

If you are extending an unreleased change that already has a changeset, update that file instead of adding another one.

## Changeset file format

A changeset is a Markdown file at `.changeset/<kebab-case-summary>.md`:

```md
---
"eridu-tech": minor
---

Add the `eridu-tech/lazy-file` entry point with lazy `Blob` and `File` implementations.

- `LazyBlob` and `LazyFile` extend the platform `Blob`/`File`.
- Content is read only when the blob/file is consumed.
```

The quoted package name must match the `name` in [`packages/eridu-tech/package.json`](../../packages/eridu-tech/package.json) (`eridu-tech`). `website` is ignored by [`.changeset/config.json`](../../.changeset/config.json), so never include it.

### Choosing the bump

- `patch` — backward-compatible bug fixes or general fixes.
- `minor` — backward-compatible features or enhancements.
- `major` — breaking changes.

List each affected package with its own bump.

### Writing the summary

- Describe the user-facing behavior, not the implementation or commit history.
- Lead with a short sentence, then bullets for details; include code snippets when helpful.
- Do not reference commit types or scopes.

## Commands

```sh
npx changeset add        # create a new changeset file (interactive)
npx changeset status     # read-only: list pending changesets and validate them
```
