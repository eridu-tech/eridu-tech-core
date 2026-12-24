---
name: testing
description: Repository testing conventions for Vitest through the Vite+ package (`vite-plus`). Use when creating, updating, reviewing, organizing, running, or debugging tests in this repository, including co-located unit tests, reusable contract test suites, mocks, fake timers, and test tags.
argument-hint: "[test file or pattern]"
---

# Vitest via Vite+

This repository runs Vitest through Vite+. Import test APIs and types from `vite-plus/test`; never import from `vitest` or `node:test`.

## Imports

```ts
import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import type { ExpectStatic, SuiteAPI, TestAPI } from "vite-plus/test";
```

Use `@/...` imports for source files. Relative imports fail lint (`no-relative-import-paths`).

## File placement and naming

- Co-locate unit tests next to the implementation as `<name>.test.ts`.
- Use role suffixes when testing a specific role: `<name>.adapter.test.ts`, `<name>.provider.test.ts`, `<name>.resolver.test.ts`, or `<name>.resolver.provider.test.ts`.
- Put contract error tests under `<module>/contracts/<name>.errors.test.ts`.
- Put reusable contract suites under `<module>/impl/test-utilities/<name>.test-suite.ts` and export them through `impl/test-utilities/_module-exports.ts`.
- Follow the module layout rules from the `module-structure` skill.
- Test files are excluded from the package build by `packages/eridu-tech/vite.config.ts`.

## Choosing the test type

- Test adapters with integration tests against the concrete adapter implementation, not mocks. Derive the test cases from the contract, using its method signatures and behavior documentation to cover every documented behavior.
- Use integration tests for components whose behavior does not change depending on the adapter implementation, such as the cache component (but not the rate limiter component).
- Use mocks and spies for components whose behavior changes depending on the adapter implementation, such as the rate limiter component, and verify the interactions with the mocked adapter.
- Use unit tests only for simpler isolated functions.

## Structure and naming

- Wrap each `.test.ts` file in a top-level `describe` with registered tags, for example:

```ts
describe("class: MemoryLockAdapter", { tags: ["Memory", "Adapters", "Impl", "Lock"] }, () => {
    test("Should remove expired locks", () => {
        // ...
    });
});
```

- Use lowercase target labels for `describe` blocks: `"class: ..."`, `"function: ..."`, `"method: ..."`, `"static method: ..."`, `"setting: ..."`, `"constructor:"`, or `"getter: ..."`. Contract error tests use `"file: <name>.ts"` as the top-level label.
- Use `test("Should ...", ...)` for cases; current tests use `test`, not `it`.
- Tag with the registered infrastructure, test kind, and module tags, for example `["Memory", "Adapters", "Impl", "Lock"]`, `["Core", "Impl", "Cache"]`, or `["Contracts", "Cache"]`.
- Tags are declared in `packages/eridu-tech/vite.config.ts` and typed in `packages/eridu-tech/vitest.shims.ts`. Strict tag checking is enabled by default, so unregistered tags fail the test run.
- When adding a new component, add its component tag to `packages/eridu-tech/vitest.shims.ts` and include that tag in the top-level `describe` of every `*.test.ts` file for the component.

## Reusable test suites

- Suite files export a `*TestSuite(settings)` function and import test API types from `vite-plus/test`.
- Suite settings consistently accept `expect`, `test`, `describe`, and `beforeEach`, plus factory callbacks such as `createAdapter`, `createCache`, `createContainer`, `createLockFactory`, or `createEventBus`. Optional fields configure delay buffers or feature toggles.
- A suite defines its own untagged `describe` such as `describe("<Contract> tests:", ...)`; the consuming `.test.ts` owns the top-level tagged `describe`.
- Consume a suite from the implementation's test file and import it through `impl/test-utilities/_module-exports.js`:

```ts
describe("class: MemoryLockAdapter", { tags: ["Memory", "Adapters", "Impl", "Lock"] }, () => {
    lockAdapterTestSuite({
        createAdapter: () => new MemoryLockAdapter(),
        test,
        beforeEach,
        expect,
        describe,
    });
});
```

## Shared test utilities

- When the same or a similar function/code is copied across at least two test files, refactor it into `packages/eridu-tech/src/test-utilities/impl` and import the shared helper instead of duplicating it.

## Assertions, mocks, and timers

- Use `expect(...).toBe(...)`, `toEqual(...)`, and `await expect(promise).rejects.toThrow(ErrorType)`.
- Create fresh instances and adapters in `beforeEach`; use `afterEach` or `afterAll` to de-initialize resources such as database connections.
- Do not use a single helper function that performs all test setup. Put all setup code inside `beforeEach` hooks instead; nested `describe` blocks may define additional `beforeEach` hooks for their own setup.
- Type mocks with their signature where possible, for example `vi.fn<EventListenerFn<BaseEvent>>()` or `vi.spyOn(adapter, "dispatch")`.
- Track callback invocations with `vi.fn()` mocks or `vi.spyOn()` spies, never with local array or boolean variables mutated inside callbacks.
- The package sets `clearMocks: false`, so call `vi.clearAllMocks()` or `vi.restoreAllMocks()` explicitly in `beforeEach`/`afterEach` when tests depend on clean mocks.
- Use `vi.useFakeTimers()` for timing-sensitive tests and restore real timers in cleanup.
- Lint rejects conditional expectations, focused tests, disabled tests, duplicate titles, and tests without expectations.

Do not accumulate callback arguments in arrays or flip boolean flags inside callbacks. Use `vi.fn()` for callback arguments and `vi.spyOn()` for existing methods, then assert on the mock's recorded calls.

Before:

```ts
test("Should forward events", () => {
    const received: string[] = [];
    let finished = false;

    eventBus.on("message", (event) => {
        received.push(event.payload);
        finished = true;
    });

    eventBus.dispatch(new MessageEvent("hello"));

    expect(received).toEqual(["hello"]);
    expect(finished).toBe(true);
});
```

After:

```ts
test("Should forward events", () => {
    const listener = vi.fn<(event: MessageEvent) => void>();

    eventBus.on("message", listener);
    eventBus.dispatch(new MessageEvent("hello"));

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith(new MessageEvent("hello"));
});
```

## Running tests

From the repository root:

```sh
# Whole package suite
vp -C packages/eridu-tech test

# Single test file
vp -C packages/eridu-tech test src/cache/impl/plugins/with-cache-prefix/with-cache-prefix.test.ts

# Filter by test name
vp -C packages/eridu-tech test src/cache/impl/plugins/with-cache-prefix/with-cache-prefix.test.ts -t "Should prefix"

# Filter by registered tags
vp -C packages/eridu-tech test --tagsFilter "Cache && Memory"

# Watch mode
vp -C packages/eridu-tech test watch
```

`vp run test` from the repository root also delegates to `vp -C packages/eridu-tech test`.

Run `vp check` from the repository root after changing tests to verify formatting, linting, and type checking.
