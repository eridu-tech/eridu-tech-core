/**
 * @module DI
 */

import { describe, expect, test, vi } from "vitest";

import { diToken, optionalDiToken } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/eager-container-adapter.js";
import { Container } from "@/di/implementations/derivables/container/container.js";

describe(
    "class: EagerContainerAdapter",
    { tags: ["Memory", "Adapters", "Di"] },
    () => {
        describe("method: init", () => {
            describe("graph without optional dependencies", () => {
                test("Should initialize each node exactly once for graph (a, b)", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);

                    const a = container.registerFactory({
                        label: "a",
                        factory: createA,
                    });
                    const b = container.registerFactory({
                        label: "b",
                        factory: createB,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                });

                test("Should initialize each node exactly once for graph (a -> b -> c)", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);

                    const c = container.registerFactory({
                        label: "c",
                        factory: createC,
                    });
                    const b = container.registerFactory({
                        label: "b",
                        deps: { c },
                        factory: createB,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                    expect(container.resolve(c)).toBe(1);
                });

                test("Should initialize each node exactly once for graph (a -> b, a -> c)", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);

                    const b = container.registerFactory({
                        label: "b",
                        factory: createB,
                    });
                    const c = container.registerFactory({
                        label: "c",
                        factory: createC,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b, c },
                        factory: createA,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                    expect(container.resolve(c)).toBe(1);
                });

                test("Should initialize each node exactly once for graph (a -> b, c -> b)", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);

                    const b = container.registerFactory({
                        label: "b",
                        factory: createB,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });
                    const c = container.registerFactory({
                        label: "c",
                        deps: { b },
                        factory: createC,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                    expect(container.resolve(c)).toBe(1);
                });
            });

            describe("graph with an optional dependency", () => {
                test("Should initialize each node exactly once for graph (a -> b) when b is optional and exists", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);

                    const b = optionalDiToken(diToken<number>("b"));
                    container.overrideFactory({
                        token: b,
                        deps: {},
                        factory: createB,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                });

                test("Should initialize without throwing for graph (a -> b) when b is optional and does not exist", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const b = optionalDiToken(diToken<number>("b"));

                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBeNull();
                });

                test("Should initialize each node exactly once for graph (a -> b -> c) when b is optional and exists", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);

                    const c = container.registerFactory({
                        label: "c",
                        factory: createC,
                    });
                    const b = optionalDiToken(diToken<number>("b"));
                    container.overrideFactory({
                        token: b,
                        deps: { c },
                        factory: createB,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                    expect(container.resolve(c)).toBe(1);
                });

                test("Should initialize without throwing for graph (a -> b -> c) when b is optional and does not exist", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    const b = optionalDiToken(diToken<number>("b"));

                    const c = container.registerFactory({
                        label: "c",
                        factory: createC,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBeNull();
                    expect(container.resolve(c)).toBe(1);
                });

                test("Should initialize each node exactly once for graph (a -> b, c -> b) when b is optional and exists", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);

                    const b = optionalDiToken(diToken<number>("b"));
                    container.overrideFactory({
                        token: b,
                        deps: {},
                        factory: createB,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });
                    const c = container.registerFactory({
                        label: "c",
                        deps: { b },
                        factory: createC,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                    expect(container.resolve(c)).toBe(1);
                });

                test("Should initialize without throwing for graph (a -> b, c -> b) when b is optional and does not exist", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    const b = optionalDiToken(diToken<number>("b"));

                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });
                    const c = container.registerFactory({
                        label: "c",
                        deps: { b },
                        factory: createC,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBeNull();
                    expect(container.resolve(c)).toBe(1);
                });
            });

            describe("override before init", () => {
                test("Should initialize (a -> b -> d) instead of (a -> b -> c) after overriding b", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    const createD = vi.fn(() => 1);

                    const c = diToken<number>("c");
                    const b = container.registerFactory({
                        label: "b",
                        deps: { c },
                        factory: createB,
                    });
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });

                    const d = container.registerFactory({
                        label: "d",
                        factory: createD,
                    });
                    container.overrideFactory({
                        token: b,
                        deps: { d },
                        factory: createB,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createB).toHaveBeenCalledTimes(1);
                    expect(createD).toHaveBeenCalledTimes(1);
                    expect(createC).not.toHaveBeenCalled();
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(b)).toBe(1);
                    expect(container.resolve(d)).toBe(1);
                    expect(container.resolve(c)).toBeNull();
                });

                test("Should initialize (a -> d, c -> d) instead of (a -> b, c -> b) after replacing b with d", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const createA = vi.fn(() => 1);
                    const createB = vi.fn(() => 1);
                    const createC = vi.fn(() => 1);
                    const createD = vi.fn(() => 1);

                    const b = diToken<number>("b");
                    const a = container.registerFactory({
                        label: "a",
                        deps: { b },
                        factory: createA,
                    });
                    const c = container.registerFactory({
                        label: "c",
                        deps: { b },
                        factory: createC,
                    });

                    const d = container.registerFactory({
                        label: "d",
                        factory: createD,
                    });
                    container.overrideFactory({
                        token: a,
                        deps: { d },
                        factory: createA,
                    });
                    container.overrideFactory({
                        token: c,
                        deps: { d },
                        factory: createC,
                    });

                    await container.init();

                    expect(createA).toHaveBeenCalledTimes(1);
                    expect(createC).toHaveBeenCalledTimes(1);
                    expect(createD).toHaveBeenCalledTimes(1);
                    expect(createB).not.toHaveBeenCalled();
                    expect(container.resolve(a)).toBe(1);
                    expect(container.resolve(c)).toBe(1);
                    expect(container.resolve(d)).toBe(1);
                    expect(container.resolve(b)).toBeNull();
                });
            });

            describe("cyclic dependencies", () => {
                test("Should throw when a node depends on itself (a -> a)", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const a = diToken<number>("a");

                    container.overrideFactory({
                        token: a,
                        deps: { a },
                        factory: () => 1,
                    });

                    await expect(container.init()).rejects.toThrow(
                        "cyclic dependency detected",
                    );
                });

                test("Should throw when nodes form a cycle (a -> b -> a)", async () => {
                    const container = new Container({
                        adapter: new EagerContainerAdapter(),
                    });
                    const a = diToken<number>("a");
                    const b = diToken<number>("b");

                    container.overrideFactory({
                        token: a,
                        deps: { b },
                        factory: () => 1,
                    });
                    container.overrideFactory({
                        token: b,
                        deps: { a },
                        factory: () => 1,
                    });

                    await expect(container.init()).rejects.toThrow(
                        "cyclic dependency detected",
                    );
                });
            });
        });
    },
);
