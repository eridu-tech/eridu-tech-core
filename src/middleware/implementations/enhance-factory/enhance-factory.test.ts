import { afterEach, describe, expect, test, vi } from "vitest";

import { enhanceFactory } from "@/middleware/implementations/enhance-factory/enhance-factory.js";
import { useFactory } from "@/middleware/implementations/use-factory/_module.js";

import type {
    MiddlewareFn,
    NextFn,
    Use,
} from "@/middleware/contracts/_module-exports.js";

describe(
    "function: enhanceFactory",
    { tags: ["Memory", "Implementations", "Middleware"] },
    () => {
        afterEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        test("Should call underlying Use when enhancing a object literal method", () => {
            const use = vi.fn(useFactory()) as Use;
            const enhance = enhanceFactory(use);

            const objectLiteral = {
                methodA(_value: string): void {},
                methodB(_value: string): void {},
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            enhance(objectLiteral, "methodA", middlewareA);

            const value = "value";
            objectLiteral.methodA(value);

            expect(use).toHaveBeenCalledOnce();
        });
        test("Should call underlying middleware with correct args when enhanced object literal method is invoked", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            const objectLiteral = {
                methodA(_value: string): void {},
                methodB(_value: string): void {},
            };
            const methodName = objectLiteral.methodA.name;

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            enhance(objectLiteral, "methodA", middlewareA);

            const value = "value";
            objectLiteral.methodA(value);

            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: [value],
                next: expect.any(Function) as NextFn<[value: string]>,
                name: methodName,
            });
        });
        test("Should not call underlying middleware when non-enhanced object literal method is invoked", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            const objectLiteral = {
                methodA(_value: string): void {},
                methodB(_value: string): void {},
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            enhance(objectLiteral, "methodA", middlewareA);

            const value = "value";
            objectLiteral.methodB(value);

            expect(middlewareA).not.toHaveBeenCalled();
        });
        test("Should call underlying Use when enhancing a class instance method", () => {
            const use = vi.fn(useFactory()) as Use;
            const enhance = enhanceFactory(use);

            class Test {
                methodA(_value: string): void {}
                methodB(_value: string): void {}
            }
            const instance = new Test();

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            enhance(instance, "methodA", middlewareA);

            const value = "value";
            instance.methodA(value);

            expect(use).toHaveBeenCalledOnce();
        });
        test("Should call underlying middleware with correct args when enhanced class instance method is invoked", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            class Test {
                methodA(_value: string): void {}
                methodB(_value: string): void {}
            }
            const instance = new Test();
            const methodName = instance.methodA.name;

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            enhance(instance, "methodA", middlewareA);

            const value = "value";
            instance.methodA(value);

            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: [value],
                next: expect.any(Function) as NextFn<[value: string]>,
                name: methodName,
            });
        });
        test("Should not call underlying middleware when non-enhanced class instance method is invoked", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            class Test {
                methodA(_value: string): void {}
                methodB(_value: string): void {}
            }
            const instance = new Test();

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            enhance(instance, "methodA", middlewareA);

            const value = "value";
            instance.methodB(value);

            expect(middlewareA).not.toHaveBeenCalled();
        });

        test("Should execute middlewares in last-in-first-out order when enhancing the same method multiple times", () => {
            const enhance = enhanceFactory(useFactory());
            const obj = {
                method(_value: string): string {
                    return "original";
                },
            };

            const executionOrder: Array<string> = [];

            enhance(obj, "method", ({ args, next }) => {
                executionOrder.push("first before");
                const result = next(args);
                executionOrder.push("first after");
                return result;
            });

            enhance(obj, "method", ({ args, next }) => {
                executionOrder.push("second before");
                const result = next(args);
                executionOrder.push("second after");
                return result;
            });

            obj.method("test");

            expect(executionOrder).toEqual([
                "second before",
                "first before",
                "first after",
                "second after",
            ]);
        });

        test("Should apply a single middleware to every method of an object literal", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            const objectLiteral = {
                count: 0,
                methodA(_value: string): string {
                    return "a";
                },
                methodB(_value: string): string {
                    return "b";
                },
            };

            enhance(objectLiteral, middleware);

            expect(objectLiteral.methodA("value")).toBe("a");
            expect(objectLiteral.methodB("value")).toBe("b");
            expect(objectLiteral.count).toBe(0);
            expect(middleware).toHaveBeenCalledTimes(2);
        });

        test("Should apply every middleware of an array to every method", () => {
            const enhance = enhanceFactory(useFactory());
            const first = vi.fn<MiddlewareFn>(({ args, next }) => next(args));
            const second = vi.fn<MiddlewareFn>(({ args, next }) => next(args));

            const objectLiteral = {
                methodA(_value: string): string {
                    return "a";
                },
                methodB(_value: string): string {
                    return "b";
                },
            };

            enhance(objectLiteral, [first, second]);

            expect(objectLiteral.methodA("value")).toBe("a");
            expect(objectLiteral.methodB("value")).toBe("b");
            expect(first).toHaveBeenCalledTimes(2);
            expect(second).toHaveBeenCalledTimes(2);
        });

        test("Should enhance every instance method when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            class Test {
                methodA(): string {
                    return "a";
                }

                methodB(): string {
                    return "b";
                }
            }

            const instance = new Test();

            enhance(instance, middleware);

            expect(instance.methodA()).toBe("a");
            expect(instance.methodB()).toBe("b");
            expect(
                middleware.mock.calls.map(([args]) => args.name).sort(),
            ).toEqual(["methodA", "methodB"]);
        });

        test("Should not enhance instance variables when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            class Test {
                count = 1;

                method(): string {
                    return "method";
                }
            }

            const instance = new Test();

            enhance(instance, middleware);

            expect(instance.method()).toBe("method");
            expect(instance.count).toBe(1);
            expect(middleware.mock.calls.map(([args]) => args.name)).toEqual([
                "method",
            ]);
        });

        test("Should not enhance accessors when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            class Test {
                get description(): string {
                    return "description";
                }

                method(): string {
                    return "method";
                }
            }

            const instance = new Test();

            enhance(instance, middleware);

            expect(instance.description).toBe("description");
            expect(instance.method()).toBe("method");
            expect(middleware.mock.calls.map(([args]) => args.name)).toEqual([
                "method",
            ]);
        });

        test("Should skip JS private instance members when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            class Test {
                #secret = "secret";

                #hidden(): string {
                    return this.#secret;
                }

                reveal(): string {
                    return this.#hidden();
                }
            }

            const instance = new Test();

            enhance(instance, middleware);

            expect(instance.reveal()).toBe("secret");
            expect(middleware.mock.calls.map(([args]) => args.name)).toEqual([
                "reveal",
            ]);
        });

        test("Should enhance every static method when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            // eslint-disable-next-line @typescript-eslint/no-extraneous-class
            class Test {
                static methodA(): string {
                    return "a";
                }

                static methodB(): string {
                    return "b";
                }
            }

            enhance(Test, middleware);

            expect(Test.methodA()).toBe("a");
            expect(Test.methodB()).toBe("b");
            expect(
                middleware.mock.calls.map(([args]) => args.name).sort(),
            ).toEqual(["methodA", "methodB"]);
        });

        test("Should not enhance static variables when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            // eslint-disable-next-line @typescript-eslint/no-extraneous-class
            class Test {
                static count = 1;

                static method(): string {
                    return "method";
                }
            }

            enhance(Test, middleware);

            expect(Test.method()).toBe("method");
            expect(Test.count).toBe(1);
            expect(middleware.mock.calls.map(([args]) => args.name)).toEqual([
                "method",
            ]);
        });

        test("Should skip JS private static members when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            // eslint-disable-next-line @typescript-eslint/no-extraneous-class
            class Test {
                static #secret = "secret";

                static #hidden(): string {
                    return Test.#secret;
                }

                static reveal(): string {
                    return Test.#hidden();
                }
            }

            enhance(Test, middleware);

            expect(Test.reveal()).toBe("secret");
            expect(middleware.mock.calls.map(([args]) => args.name)).toEqual([
                "reveal",
            ]);
        });

        test("Should enhance static methods inherited from a parent class and skip the parent's private static members when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            // eslint-disable-next-line @typescript-eslint/no-extraneous-class
            class Parent {
                static #secret = "secret";

                static #hidden(): string {
                    return Parent.#secret;
                }

                static parentMethod(): string {
                    return "parent";
                }

                static parentReveal(): string {
                    return Parent.#hidden();
                }
            }

            class Child extends Parent {
                static childMethod(): string {
                    return "child";
                }
            }

            enhance(Child, middleware);

            expect(Child.childMethod()).toBe("child");
            expect(Child.parentMethod()).toBe("parent");
            expect(Child.parentReveal()).toBe("secret");
            expect(
                middleware.mock.calls.map(([args]) => args.name).sort(),
            ).toEqual(["childMethod", "parentMethod", "parentReveal"]);
        });

        test("Should enhance instance methods inherited from a parent class and skip the parent's private instance members when called without keys", () => {
            const enhance = enhanceFactory(useFactory());
            const middleware = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            class Parent {
                #secret = "secret";

                #hidden(): string {
                    return this.#secret;
                }

                parentMethod(): string {
                    return "parent";
                }

                parentReveal(): string {
                    return this.#hidden();
                }
            }

            class Child extends Parent {
                childMethod(): string {
                    return "child";
                }
            }

            const instance = new Child();

            enhance(instance, middleware);

            expect(instance.childMethod()).toBe("child");
            expect(instance.parentMethod()).toBe("parent");
            expect(instance.parentReveal()).toBe("secret");
            expect(
                middleware.mock.calls.map(([args]) => args.name).sort(),
            ).toEqual(["childMethod", "parentMethod", "parentReveal"]);
        });

        test("Should enhance a method identified by a string field", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            const objectLiteral = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                "method-a"(_value: string): string {
                    return "string";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            enhance(objectLiteral, "method-a", middlewareA);

            expect(objectLiteral["method-a"]("value")).toBe("string");
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "method-a",
            });
        });

        test("Should enhance a method identified by a numeric field", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            const objectLiteral = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                1(_value: string): string {
                    return "number";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            enhance(objectLiteral, 1, middlewareA);

            expect(objectLiteral[1]("value")).toBe("number");
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "1",
            });
        });

        test("Should enhance a method identified by a symbol field", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);

            const methodKey = Symbol("methodKey");
            const objectLiteral = {
                [methodKey](_value: string): string {
                    return "symbol";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            enhance(objectLiteral, methodKey, middlewareA);

            expect(objectLiteral[methodKey]("value")).toBe("symbol");
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "[methodKey]",
            });
        });
    },
);
