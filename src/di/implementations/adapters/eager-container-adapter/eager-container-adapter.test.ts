/**
 * @module DI
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import {
    diToken,
    optionalDiToken,
    ValidationDiError,
} from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/eager-container-adapter.js";
import { containerAdapterTestSuite } from "@/di/implementations/test-utilities/_module-exports.js";

describe(
    "class: EagerContainerAdapter",
    { tags: ["Memory", "Adapters", "Di"] },
    () => {
        let adapter: EagerContainerAdapter;

        beforeEach(() => {
            adapter = new EagerContainerAdapter();
        });

        containerAdapterTestSuite({
            createAdapter: () => adapter,
            test,
            beforeEach,
            expect,
            describe,
        });

        describe("method: init", () => {
            describe("graph without optional dependencies", () => {
                test("Should initialize each node exactly once for graph (a, b)", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: a,
                        deps: {},
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: b,
                        deps: {},
                        factory: createB,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                });
                test("Should initialize each node exactly once for graph (a -> b -> c)", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: c,
                        deps: {},
                        factory: createC,
                    });
                    adapter.registerFactory({
                        token: b,
                        deps: { c },
                        factory: createB,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                    expect(adapter.resolve(c)).toBe(1);
                });
                test("Should initialize each node exactly once for graph (a -> b, a -> c)", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: b,
                        deps: {},
                        factory: createB,
                    });
                    adapter.registerFactory({
                        token: c,
                        deps: {},
                        factory: createC,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b, c },
                        factory: createA,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                    expect(adapter.resolve(c)).toBe(1);
                });
                test("Should initialize each node exactly once for graph (a -> b, c -> b)", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: b,
                        deps: {},
                        factory: createB,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: c,
                        deps: { b },
                        factory: createC,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                    expect(adapter.resolve(c)).toBe(1);
                });
            });
            describe("graph with an optional dependency", () => {
                test("Should initialize each node exactly once for graph (a -> b -> c) when b is optional and exists", () => {
                    const a = diToken<number>("a");
                    const b = optionalDiToken(diToken<number>("b"));
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: c,
                        deps: {},
                        factory: createC,
                    });
                    adapter.registerFactory({
                        token: b,
                        deps: { c },
                        factory: createB,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                    expect(adapter.resolve(c)).toBe(1);
                });
                test("Should initialize without throwing for graph (a -> b -> c) when b is optional and does not exist", () => {
                    const a = diToken<number>("a");
                    const b = optionalDiToken(diToken<number>("b"));
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: c,
                        deps: {},
                        factory: createC,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBeNull();
                    expect(adapter.resolve(c)).toBe(1);
                });
                test("Should initialize each node exactly once for graph (a -> b, c -> b) when b is optional and exists", () => {
                    const a = diToken<number>("a");
                    const b = optionalDiToken(diToken<number>("b"));
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: b,
                        deps: {},
                        factory: createB,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: c,
                        deps: { b },
                        factory: createC,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                    expect(adapter.resolve(c)).toBe(1);
                });
                test("Should initialize without throwing for graph (a -> b, c -> b) when b is optional and does not exist", () => {
                    const a = diToken<number>("a");
                    const b = optionalDiToken(diToken<number>("b"));
                    const c = diToken<number>("c");
                    const createA = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: c,
                        deps: { b },
                        factory: createC,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBeNull();
                    expect(adapter.resolve(c)).toBe(1);
                });
            });
            describe("override before init", () => {
                test("Should initialize (a -> b -> d) instead of (a -> b -> c) after overriding b", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const c = diToken<number>("c");
                    const d = diToken<number>("d");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createD = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: b,
                        deps: { c },
                        factory: createB,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: d,
                        deps: {},
                        factory: createD,
                    });
                    adapter.registerFactory({
                        token: b,
                        deps: { d },
                        factory: createB,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createD).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(b)).toBe(1);
                    expect(adapter.resolve(d)).toBe(1);
                    expect(adapter.resolve(c)).toBeNull();
                });
                test("Should initialize (a -> d, c -> d) instead of (a -> b, c -> b) after replacing b with d", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const c = diToken<number>("c");
                    const d = diToken<number>("d");
                    const createA = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    const createD = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: c,
                        deps: { b },
                        factory: createC,
                    });
                    adapter.registerFactory({
                        token: d,
                        deps: {},
                        factory: createD,
                    });
                    adapter.registerFactory({
                        token: a,
                        deps: { d },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: c,
                        deps: { d },
                        factory: createC,
                    });
                    adapter.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(createD).toHaveBeenCalledTimes(1);
                    expect(adapter.resolve(a)).toBe(1);
                    expect(adapter.resolve(c)).toBe(1);
                    expect(adapter.resolve(d)).toBe(1);
                    expect(adapter.resolve(b)).toBeNull();
                });
            });
            describe("cyclic dependencies", () => {
                test("Should throw a ValidationDiError when a node depends on itself (a -> a)", () => {
                    const a = diToken<number>("a");
                    const createA = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: a,
                        deps: { a },
                        factory: createA,
                    });

                    expect(() => {
                        adapter.init();
                    }).toThrow(ValidationDiError);
                    expect(createA).not.toHaveBeenCalled();
                });
                test("Should throw a ValidationDiError when nodes form a cycle (a -> b -> a)", () => {
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    adapter.registerFactory({
                        token: a,
                        deps: { b },
                        factory: createA,
                    });
                    adapter.registerFactory({
                        token: b,
                        deps: { a },
                        factory: createB,
                    });

                    expect(() => {
                        adapter.init();
                    }).toThrow(ValidationDiError);
                    expect(createA).not.toHaveBeenCalled();
                    expect(createB).not.toHaveBeenCalled();
                });
            });
        });
        describe("method: fork", () => {
            test("Should copy registrations to the forked adapter", () => {
                const a = diToken<number>("a");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 1,
                });

                const forked = adapter.fork();
                forked.init?.();

                expect(forked.resolve(a)).toBe(1);
            });
            test("Should copy built services to the forked adapter", () => {
                const a = diToken<number>("a");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init();

                const forked = adapter.fork();

                expect(forked.resolve(a)).toBe(1);
            });
            test("Should not share its registration map with the original adapter", () => {
                const a = diToken<number>("a");
                const b = diToken<number>("b");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 1,
                });

                const forked = adapter.fork();
                forked.registerFactory({
                    token: b,
                    deps: {},
                    factory: () => 2,
                });
                adapter.init();
                forked.init?.();

                expect(adapter.resolve(b)).toBeNull();
                expect(forked.resolve(a)).toBe(1);
                expect(forked.resolve(b)).toBe(2);
            });
            test("Should not share its service map with the original adapter", () => {
                const a = diToken<number>("a");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init();

                const firstFork = adapter.fork();
                const secondFork = adapter.fork();
                adapter.deInit();
                firstFork.deInit();

                expect(secondFork.resolve(a)).toBe(1);
                expect(firstFork.resolve(a)).toBeNull();
                expect(adapter.resolve(a)).toBeNull();
            });
        });
    },
);
