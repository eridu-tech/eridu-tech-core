/**
 * @module DI
 */

import { vi } from "vite-plus/test";

import {
    diToken,
    LateRegistrationDiError,
    ServiceNotFoundDiError,
} from "@/di/contracts/_module-exports.js";

import type { TestAPI, SuiteAPI, ExpectStatic, beforeEach } from "vite-plus/test";

import type { AwaitedDeps, IContainer } from "@/di/contracts/_module-exports.js";
import type { EmptyObj, Promisable } from "@/utilities/contracts/_module-exports.js";
import type { InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * @internal
 */
export type ContainerTestSuiteSettings = {
    expect: ExpectStatic;
    test: TestAPI;
    describe: SuiteAPI;
    beforeEach: typeof beforeEach;
    createContainer: () => Promisable<IContainer>;
};

/**
 * End-to-end tests for the {@link IContainer | `IContainer`} contracts:
 * {@link IServiceRegister | `IServiceRegister`},
 * {@link IProviderRegister | `IProviderRegister`},
 * {@link IServiceOverrider | `IServiceOverrider`},
 * {@link IContainerListeners | `IContainerListeners`} and resolution.
 *
 * @internal
 */
export function containerTestSuite(settings: ContainerTestSuiteSettings): void {
    const { expect, test, describe, beforeEach: beforeEach_, createContainer } = settings;

    let container: IContainer;

    beforeEach_(async () => {
        container = await createContainer();
    });

    describe("IContainer tests:", () => {
        describe("method: registerFactory", () => {
            test("Should create a distinct token for each registration", async () => {
                const a = container.registerFactory({
                    label: "a",
                    factory: () => 1,
                });
                const b = container.registerFactory({
                    label: "a",
                    factory: () => 1,
                });
                await container.init();

                expect(a).toBeDefined();
                expect(b).toBeDefined();
                expect(a).not.toBe(b);
            });
            test("Should resolve the factory value after init", async () => {
                const token = container.registerFactory({
                    label: "a",
                    factory: () => 1,
                });
                await container.init();

                expect(container.resolve(token)).toBe(1);
            });
            test("Should pass the resolved dependencies to the factory", async () => {
                const a = container.registerFactory({
                    label: "a",
                    factory: () => 2,
                });
                const b = container.registerFactory({
                    label: "b",
                    deps: { a },
                    factory: (deps) => deps.a * 10,
                });
                await container.init();

                expect(container.resolve(b)).toBe(20);
            });
            test("Should resolve the same instance on every resolve", async () => {
                const token = container.registerFactory({
                    label: "a",
                    factory: () => ({ value: 1 }),
                });
                await container.init();
                const first = container.resolve(token);
                const second = container.resolve(token);

                expect(first).not.toBeNull();
                expect(first).toBe(second);
            });
            test("Should apply enhance before storing the service", async () => {
                const token = container.registerFactory({
                    label: "a",
                    factory: () => 2,
                    enhance: (service) => service * 10,
                });
                await container.init();

                expect(container.resolve(token)).toBe(20);
            });
            test("Should call the onAfterInit listener with the service", async () => {
                const listener = vi.fn<InvocableFn<[service: number], Promisable<void>>>();
                container.registerFactory({
                    label: "a",
                    factory: () => 1,
                    onAfterInit: listener,
                });
                await container.init();

                expect(listener).toHaveBeenCalledExactlyOnceWith(1);
            });
            test("Should call the onBeforeDeInit listener with the service", async () => {
                const listener = vi.fn<InvocableFn<[service: number], Promisable<void>>>();
                container.registerFactory({
                    label: "a",
                    factory: () => 1,
                    onBeforeDeInit: listener,
                });
                await container.init();
                await container.deInit();

                expect(listener).toHaveBeenCalledExactlyOnceWith(1);
            });
        });

        describe("method: registerValue", () => {
            test("Should resolve the registered value after init", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: "value",
                });
                await container.init();

                expect(container.resolve(token)).toBe("value");
            });
            test("Should keep falsy values", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 0,
                });
                await container.init();

                expect(container.resolve(token)).toBe(0);
            });
        });

        describe("method: alias", () => {
            test("Should resolve the same instance as the aliased service", async () => {
                const service = { value: 1 };
                const token = container.registerValue({
                    label: "a",
                    value: service,
                });
                const aliasToken = container.alias("alias", token);
                await container.init();

                expect(container.resolve(aliasToken)).toBe(service);
            });
        });

        describe("method: registerProvider", () => {
            test("Should register the provider services and return their tokens", async () => {
                const tokens = container.registerProvider((register) => {
                    return {
                        a: register.registerValue({ label: "a", value: 1 }),
                        b: register.registerValue({ label: "b", value: 2 }),
                    };
                });
                await container.init();

                expect(container.resolve(tokens.a)).toBe(1);
                expect(container.resolve(tokens.b)).toBe(2);
            });
            test("Should support nested providers", async () => {
                const tokens = container.registerProvider((register) => {
                    return register.registerProvider((nestedRegister) => {
                        return {
                            a: nestedRegister.registerValue({
                                label: "a",
                                value: 1,
                            }),
                        };
                    });
                });
                await container.init();

                expect(container.resolve(tokens.a)).toBe(1);
            });
            test("Should allow provider tokens to be used as dependencies", async () => {
                const { a } = container.registerProvider((register) => {
                    return {
                        a: register.registerValue({ label: "a", value: 2 }),
                    };
                });
                const b = container.registerFactory({
                    label: "b",
                    deps: { a },
                    factory: (deps) => deps.a * 10,
                });
                await container.init();

                expect(container.resolve(b)).toBe(20);
            });
        });

        describe("method: overrideFactory", () => {
            test("Should replace the value of an existing registration", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                container.overrideFactory({
                    token,
                    factory: () => 2,
                });
                await container.init();

                expect(container.resolve(token)).toBe(2);
            });
            test("Should replace the dependencies of an existing registration", async () => {
                const c = container.registerValue({ label: "c", value: 1 });
                const d = container.registerValue({ label: "d", value: 2 });
                const token = container.registerFactory({
                    label: "a",
                    deps: { c },
                    factory: (deps) => deps.c,
                });
                container.overrideFactory({
                    token,
                    deps: { d },
                    factory: (deps) => deps.d,
                });
                await container.init();

                expect(container.resolve(token)).toBe(2);
            });
        });

        describe("method: overrideValue", () => {
            test("Should replace the value of an existing registration", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                container.overrideValue({ token, value: 2 });
                await container.init();

                expect(container.resolve(token)).toBe(2);
            });
        });

        describe("method: fork", () => {
            test("Should inherit registered services", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                const forked = container.fork();
                await forked.init();

                expect(forked.resolve(token)).toBe(1);
            });
            test("Should isolate overrides in the child from the parent", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                const forked = container.fork();
                forked.overrideValue({ token, value: 2 });
                await container.init();
                await forked.init();

                expect(container.resolve(token)).toBe(1);
                expect(forked.resolve(token)).toBe(2);
            });
            test("Should inherit lifecycle listeners", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                const listener =
                    vi.fn<InvocableFn<[deps: AwaitedDeps<{ a: number }>], Promisable<void>>>();
                container.onAfterInit({ a: token }, listener);
                const forked = container.fork();
                forked.overrideValue({ token, value: 2 });
                await forked.init();

                expect(listener).toHaveBeenCalledExactlyOnceWith({ a: 2 });
            });
            test("Should throw LateRegistrationDiError when called after init", async () => {
                await container.init();

                expect(() => container.fork()).toThrow(LateRegistrationDiError);
            });
        });

        describe("method: forbid", () => {
            test("Should throw when resolving a forbidden token", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                container.forbid(token);
                await container.init();

                expect(() => container.resolve(token)).toThrow();
            });
            test("Should fail init when a service depends on a forbidden token", async () => {
                const a = container.registerValue({ label: "a", value: 1 });
                container.registerFactory({
                    label: "b",
                    deps: { a },
                    factory: (deps) => deps.a,
                });
                container.forbid(a);

                await expect(container.init()).rejects.toThrow();
            });
        });

        describe("method: onAfterInit", () => {
            test("Should call the listener after init", async () => {
                const listener = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                container.onAfterInit(listener);
                await container.init();

                expect(listener).toHaveBeenCalledExactlyOnceWith({});
            });
            test("Should pass the resolved and awaited dependencies to the listener", async () => {
                const a = container.registerFactory({
                    label: "a",
                    factory: () => Promise.resolve(1),
                });
                const listener =
                    vi.fn<
                        InvocableFn<[deps: AwaitedDeps<{ a: Promise<number> }>], Promisable<void>>
                    >();
                container.onAfterInit({ a }, listener);
                await container.init();

                expect(listener).toHaveBeenCalledExactlyOnceWith({ a: 1 });
            });
            test("Should support multiple listeners", async () => {
                const first = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                const second = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                container.onAfterInit([first, second]);
                await container.init();

                expect(first).toHaveBeenCalledTimes(1);
                expect(second).toHaveBeenCalledTimes(1);
            });
            test("Should throw LateRegistrationDiError when called after init", async () => {
                await container.init();

                expect(() => {
                    container.onAfterInit(() => {});
                }).toThrow(LateRegistrationDiError);
            });
        });

        describe("method: onBeforeDeInit", () => {
            test("Should not call the listener before deInit", async () => {
                const listener = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                container.onBeforeDeInit(listener);
                await container.init();

                expect(listener).not.toHaveBeenCalled();
            });
            test("Should pass the resolved dependencies to the listener", async () => {
                const a = container.registerValue({
                    label: "a",
                    value: 1,
                });
                const listener =
                    vi.fn<InvocableFn<[deps: AwaitedDeps<{ a: number }>], Promisable<void>>>();
                container.onBeforeDeInit({ a }, listener);
                await container.init();
                await container.deInit();

                expect(listener).toHaveBeenCalledExactlyOnceWith({ a: 1 });
            });
            test("Should support multiple listeners", async () => {
                const first = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                const second = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                container.onBeforeDeInit([first, second]);
                await container.init();
                await container.deInit();

                expect(first).toHaveBeenCalledTimes(1);
                expect(second).toHaveBeenCalledTimes(1);
            });
            test("Should throw LateRegistrationDiError when called after init", async () => {
                await container.init();

                expect(() => {
                    container.onBeforeDeInit(() => {});
                }).toThrow(LateRegistrationDiError);
            });
        });

        describe("method: resolve", () => {
            test("Should return null for an unregistered token", async () => {
                await container.init();

                expect(container.resolve(diToken<number>("missing"))).toBeNull();
            });
            test("Should return null after deInit", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                await container.init();
                await container.deInit();

                expect(container.resolve(token)).toBeNull();
            });
        });

        describe("method: resolveOr", () => {
            test("Should return the registered service", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                await container.init();

                expect(container.resolveOr(token, 2)).toBe(1);
            });
            test("Should return the default value when the token is not registered", async () => {
                await container.init();

                expect(container.resolveOr(diToken<number>("missing"), 2)).toBe(2);
            });
            test("Should call the lazy default", async () => {
                const lazy = vi.fn<() => number>(() => 2);
                await container.init();

                expect(container.resolveOr(diToken<number>("missing"), lazy)).toBe(2);
                expect(lazy).toHaveBeenCalledOnce();
            });
        });

        describe("method: resolveOrFail", () => {
            test("Should throw a ServiceNotFoundDiError for an unregistered token", async () => {
                await container.init();

                expect(() => container.resolveOrFail(diToken<number>("missing"))).toThrow(
                    ServiceNotFoundDiError,
                );
            });
            test("Should return the registered service", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                await container.init();

                expect(container.resolveOrFail(token)).toBe(1);
            });
        });

        describe("method: has", () => {
            test("Should return true for a registered service", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                await container.init();

                expect(container.has(token)).toBe(true);
            });
            test("Should return false after deInit", async () => {
                const token = container.registerValue({
                    label: "a",
                    value: 1,
                });
                await container.init();
                await container.deInit();

                expect(container.has(token)).toBe(false);
            });
        });

        describe("method: init", () => {
            test("Should be idempotent", async () => {
                const factory = vi.fn<() => number>(() => 1);
                const token = container.registerFactory({
                    label: "a",
                    factory,
                });
                await container.init();
                await container.init();

                expect(container.resolve(token)).toBe(1);
                expect(factory).toHaveBeenCalledTimes(1);
            });
        });

        describe("method: deInit", () => {
            test("Should be a no-op before init", async () => {
                const listener = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                container.onBeforeDeInit(listener);

                await container.deInit();

                expect(listener).not.toHaveBeenCalled();
            });
            test("Should be idempotent", async () => {
                const listener = vi.fn<(deps: EmptyObj) => Promisable<void>>();
                container.onBeforeDeInit(listener);
                await container.init();
                await container.deInit();
                await container.deInit();

                expect(listener).toHaveBeenCalledTimes(1);
            });
        });
    });
}
