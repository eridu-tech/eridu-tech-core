# Commit Guide

All commits in this repository must follow the commit conventions defined in [`.cz-config.cjs`](../../.cz-config.cjs) and be created through Commitizen.

## Creating a commit

Use the repository commit script, which runs Commitizen (`git-cz`) configured by [`.czrc`](../../.czrc) and [`.cz-config.cjs`](../../.cz-config.cjs):

```bash
vp run commit
```

[`.cz-config.cjs`](../../.cz-config.cjs) is the single source of truth for commit types, scopes, breaking-change rules, subject limits, skipped questions, and prompt messages. It is referenced in [`package.json`](../../package.json) under `config.cz-customizable.config`.

Do not bypass the configured flow with a raw `git commit -m` unless you are in a non-interactive environment (for example, an AI agent or CI automation). In that case, read [`.cz-config.cjs`](../../.cz-config.cjs) and format the message to match its configured types, scopes, and breaking-change rules exactly.

## References

- [`.cz-config.cjs`](../../.cz-config.cjs) — commit types, scopes, breaking changes, subject limit, prompts
- [`.czrc`](../../.czrc) — points Commitizen at `cz-customizable`
- [`package.json`](../../package.json) — `commit` script and `config.cz-customizable.config`
- [`.changeset`](../../.changeset) — release notes and changelog entries
