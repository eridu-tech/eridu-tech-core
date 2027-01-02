---
name: commit-all
description: Commit every pending change in the repository by grouping related files into separate commits and ordering those commits by file dependency, so contracts and shared types come first and implementations, adapters, providers, and tests follow. Use when the user asks to commit all changes, split a large change set into commits, or order commits for a new module or feature.
argument-hint: "[scope or message hint]"
---

# Commit all changes

Turn the full working tree into a sequence of focused commits. Every pending change must be committed, each commit must contain only related files, and commits must be ordered so that a commit never depends on files committed later.

## Commit conventions

Follow [`.github/agents/commit-guide.md`](../../agents/commit-guide.md) and [`.cz-config.cjs`](../../../.cz-config.cjs):

- Types: `feature`, `bug`, `fix`, `chore`, `deps`
- Known scopes: `ci/cd`, `tooling`, `documentation`, `refactor`, `enhancement`, `new-component`, or a custom scope
- Subject: short, imperative, lowercase, no trailing period, at most 100 characters
- Commit through `vp run commit` when interactive; in non-interactive runs write `git commit -m "<type>(<scope>): <subject>"` directly
- End every commit message with the `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>` trailer

## Workflow

1. Inspect what changed before planning commits:

    ```powershell
    git status --short
    git --no-pager diff --stat
    git --no-pager diff --cached --stat
    git --no-pager log -n 10 --oneline
    ```

2. Group the changed files by relation. A group is one coherent change, for example one module, one feature, one bug fix, or one tooling change. Do not mix unrelated modules or unrelated concerns in the same commit.

3. Order the groups by file dependency. Within a group, and between groups, follow the direction of imports:

    1. contracts, types, constants, and errors (`<module>/contracts/*`)
    2. core implementations (`<module>/impl/core/*`)
    3. adapters, middlewares, and plugins (`<module>/impl/adapters/*`, `impl/middlewares/*`, `impl/plugins/*`)
    4. providers and dependency-injection wiring
    5. shared test utilities (`<module>/impl/test-utilities/*`)
    6. tests (`*.test.ts`)
    7. repository plumbing that enables the above (`package.json` exports, `vite.config.ts`, `vitest.shims.ts`, that is, the files that reference the new module or adapter)

    A file that imports another file must be committed in the same commit or in a later commit than the file it imports. Use imports or `git diff` to confirm the direction when unsure.

4. For each group, in order:

    1. Stage only that group's files with `git add <paths>`. Do not use `git add -A` when other groups are still unstaged.
    2. Check exactly what is staged with `git --no-pager diff --cached --stat`.
    3. Commit with a message that matches the conventions above. Pick a scope that describes the group, for example `feature(new-component): add otp module` for a new module and `chore(refactor): extract otp state contracts` for a refactor.

5. Repeat until `git status --short` reports no staged or unstaged changes. Untracked files count as pending changes, so add them to their group.

6. Report the created commits in order, with the short hash and the commit subject.

## Rules

- Commit every pending change. If a change looks accidental, ask before committing it instead of dropping it.
- Never commit secrets, credentials, or `.env` files.
- Never run `git push` unless the user asks for it.
- Do not rewrite or reorder existing commits; only create new commits on top of the current branch.
