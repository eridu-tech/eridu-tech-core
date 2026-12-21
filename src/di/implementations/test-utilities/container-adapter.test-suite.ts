/**
 * @module DI
 */

import { diToken, optionalDiToken } from "@/di/contracts/_module-exports.js";

import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vitest";

import type { IContainerAdapter } from "@/di/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type ContainerAdapterTestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    createAdapter: () => Promisable<IContainerAdapter>;
};

/**
 * Tests the {@link IContainerAdapter | `IContainerAdapter`} contracts:
 * {@link IServiceRegisterAdapter | `IServiceRegisterAdapter`},
 * {@link IServiceResolverAdapter | `IServiceResolverAdapter`} and the
 * `deInit` lifecycle method.
 *
 * Adapters that evaluate registrations up front, such as the eager adapter,
 * are initialized with `init()` inside each test after registration.
 *
 * @internal
 */
export function containerAdapterTestSuite(
    settings: ContainerAdapterTestSuiteSettings,
): void {
    const {
        expect,
        test,
        describe,
        beforeEach: beforeEach_,
        createAdapter,
    } = settings;

    let adapter: IContainerAdapter;

    beforeEach_(async () => {
        adapter = await createAdapter();
    });

    describe("IContainerAdapter tests:", () => {
        describe("method: registerFactory", () => {
            test("Should resolve the value produced by the factory", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init?.();

                expect(adapter.resolve(token)).toBe(1);
            });
            test("Should resolve each service under its own token", () => {
                const a = diToken<number>("a");
                const b = diToken<string>("b");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 1,
                });
                adapter.registerFactory({
                    token: b,
                    deps: {},
                    factory: () => "b",
                });
                adapter.init?.();

                expect(adapter.resolve(a)).toBe(1);
                expect(adapter.resolve(b)).toBe("b");
            });
            test("Should pass the resolved dependencies to the factory", () => {
                const a = diToken<number>("a");
                const b = diToken<number>("b");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 2,
                });
                adapter.registerFactory({
                    token: b,
                    deps: { a },
                    factory: (deps) => deps.a * 10,
                });
                adapter.init?.();

                expect(adapter.resolve(b)).toBe(20);
            });
            test("Should resolve nested dependencies", () => {
                const a = diToken<number>("a");
                const b = diToken<number>("b");
                const c = diToken<number>("c");
                adapter.registerFactory({
                    token: a,
                    deps: {},
                    factory: () => 1,
                });
                adapter.registerFactory({
                    token: b,
                    deps: { a },
                    factory: (deps) => deps.a + 1,
                });
                adapter.registerFactory({
                    token: c,
                    deps: { b },
                    factory: (deps) => deps.b + 1,
                });
                adapter.init?.();

                expect(adapter.resolve(c)).toBe(3);
            });
            test("Should pass the registered service to an optional dependency", () => {
                const a = diToken<number>("a");
                const b = optionalDiToken(diToken<number>("b"));
                adapter.registerFactory({
                    token: b,
                    deps: {},
                    factory: () => 2,
                });
                adapter.registerFactory({
                    token: a,
                    deps: { b },
                    factory: (deps) => deps.b,
                });
                adapter.init?.();

                expect(adapter.resolve(a)).toBe(2);
            });
            test("Should pass the registered service to an optional dependency registered under the original token", () => {
                const a = diToken<number>("a");
                const b = diToken<number>("b");
                const optionalB = optionalDiToken(b);
                adapter.registerFactory({
                    token: b,
                    deps: {},
                    factory: () => 2,
                });
                adapter.registerFactory({
                    token: a,
                    deps: { b: optionalB },
                    factory: (deps) => deps.b,
                });
                adapter.init?.();

                expect(adapter.resolve(a)).toBe(2);
                expect(adapter.resolve(b)).toBe(2);
                expect(adapter.resolve(optionalB)).toBe(2);
            });
            test("Should pass null to an optional dependency that is not registered", () => {
                const a = diToken<{ b: number | null }>("a");
                const b = optionalDiToken(diToken<number>("b"));
                adapter.registerFactory({
                    token: a,
                    deps: { b },
                    factory: (deps) => ({ b: deps.b }),
                });
                adapter.init?.();

                expect(adapter.resolve(a)).toEqual({ b: null });
                expect(adapter.resolve(b)).toBeNull();
            });
            test("Should override an existing registration for the same token", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 2,
                });
                adapter.init?.();

                expect(adapter.resolve(token)).toBe(2);
            });
            test("Should allow registering again after deInit", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init?.();

                adapter.deInit();
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 2,
                });
                adapter.init?.();

                expect(adapter.resolve(token)).toBe(2);
            });
        });
        describe("method: resolve", () => {
            test("Should return null for an unregistered token", () => {
                adapter.init?.();

                expect(adapter.resolve(diToken<number>("missing"))).toBeNull();
            });
            test("Should return the registered service", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init?.();

                expect(adapter.resolve(token)).toBe(1);
            });
            test("Should return falsy services", () => {
                const zero = diToken<number>("zero");
                const empty = diToken<string>("empty");
                adapter.registerFactory({
                    token: zero,
                    deps: {},
                    factory: () => 0,
                });
                adapter.registerFactory({
                    token: empty,
                    deps: {},
                    factory: () => "",
                });
                adapter.init?.();

                expect(adapter.resolve(zero)).toBe(0);
                expect(adapter.resolve(empty)).toBe("");
            });
            test("Should resolve the same token repeatedly", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init?.();

                expect(adapter.resolve(token)).toBe(1);
                expect(adapter.resolve(token)).toBe(1);
            });
        });
        describe("method: deInit", () => {
            test("Should not throw when called before any registration", () => {
                expect(() => {
                    adapter.deInit();
                }).not.toThrow();
            });
            test("Should clear registered services", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init?.();

                adapter.deInit();

                expect(adapter.resolve(token)).toBeNull();
            });
            test("Should be safe to call twice", () => {
                const token = diToken<number>("a");
                adapter.registerFactory({
                    token,
                    deps: {},
                    factory: () => 1,
                });
                adapter.init?.();

                adapter.deInit();
                expect(() => {
                    adapter.deInit();
                }).not.toThrow();
                expect(adapter.resolve(token)).toBeNull();
            });
        });
    });
}
