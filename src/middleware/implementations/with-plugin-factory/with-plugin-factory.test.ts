import { afterEach, describe, expect, test, vi } from "vitest";

import { enhanceFactory } from "@/middleware/implementations/enhance-factory/enhance-factory.js";
import { useFactory } from "@/middleware/implementations/use-factory/_module.js";
import { withPluginFactory } from "@/middleware/implementations/with-plugin-factory/with-plugin-factory.js";

import type {
    Enhance,
    MiddlewareFn,
    NextFn,
    PluginFn,
    Use,
} from "@/middleware/contracts/_module-exports.js";

describe(
    "function: withPluginFactory",
    { tags: ["Memory", "Implementations", "Middleware"] },
    () => {
        afterEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        test("Should call underlying Enhance when applying plugin on a object literal method", () => {
            const enhance = vi.fn() as Enhance;
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                methodA(_value: string): void {},
                methodB(_value: string): void {},
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn("methodA", middlewareA);
            };

            withPlugin(objectLiteral, plugin);

            expect(enhance).toHaveBeenCalledOnce();
        });
        test("Should call underlying Use when applying plugin on a object literal method", () => {
            const use = vi.fn(useFactory()) as Use;
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                methodA(_value: string): void {},
                methodB(_value: string): void {},
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn("methodA", middlewareA);
            };

            const enhancedInstance = withPlugin(objectLiteral, plugin);

            const value = "value";
            enhancedInstance.methodA(value);

            expect(use).toHaveBeenCalledOnce();
        });
        test("Should call underlying middleware with correct args when enhanced object literal method is invoked", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                methodA(_value: string): void {},
                methodB(_value: string): void {},
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn("methodA", middlewareA);
            };

            const methodName = objectLiteral.methodA.name;
            const enhancedInstance = withPlugin(objectLiteral, plugin);

            const value = "value";
            enhancedInstance.methodA(value);

            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: [value],
                next: expect.any(Function) as NextFn<[value: string]>,
                name: methodName,
            });
        });
        test("Should call underlying Enhance when applying plugin on a class instance method", () => {
            const enhance = vi.fn() as Enhance;
            const withPlugin = withPluginFactory(enhance);

            class Test {
                methodA(_value: string): void {}
                methodB(_value: string): void {}
            }
            const instance = new Test();

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            const plugin: PluginFn<Test> = ({ enhance: enhanceFn }) => {
                enhanceFn("methodA", middlewareA);
            };

            withPlugin(instance, plugin);

            expect(enhance).toHaveBeenCalledOnce();
        });
        test("Should call underlying Use when applying plugin on a class instance method", () => {
            const use = vi.fn(useFactory()) as Use;
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            class Test {
                methodA(_value: string): void {}
                methodB(_value: string): void {}
            }
            const instance = new Test();

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            const plugin: PluginFn<Test> = ({ enhance: enhanceFn }) => {
                enhanceFn("methodA", middlewareA);
            };

            const enhancedInstance = withPlugin(instance, plugin);

            const value = "value";
            enhancedInstance.methodA(value);

            expect(use).toHaveBeenCalledOnce();
        });
        test("Should call underlying middleware with correct args when enhanced class instance method is invoked", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            class Test {
                methodA(_value: string): void {}
                methodB(_value: string): void {}
            }
            const instance = new Test();
            const methodName = instance.methodA.name;

            const middlewareA = vi.fn<MiddlewareFn<[value: string], void>>();

            const plugin: PluginFn<Test> = ({ enhance: enhanceFn }) => {
                enhanceFn("methodA", middlewareA);
            };

            const enhancedInstance = withPlugin(instance, plugin);

            const value = "value";
            enhancedInstance.methodA(value);

            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: [value],
                next: expect.any(Function) as NextFn<[value: string]>,
                name: methodName,
            });
        });
        test("Should return false for referential equality for object literals", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const plugin = withPluginFactory(enhance);

            const obj = { a: 1, b: "hello", c: true };

            const copiedObj = plugin(obj, []);

            expect(copiedObj).not.toBe(obj);
        });
        test("Should copy the object literal", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const plugin = withPluginFactory(enhance);

            const obj = { a: 1, b: "hello", c: true };
            const copiedObj = plugin(obj, []);

            expect(copiedObj).toEqual(obj);
        });
        test("Should return false for referential equality for class instances", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const plugin = withPluginFactory(enhance);

            class Person {
                constructor(
                    public name: string,
                    public age: number,
                ) {}

                getGreeting(): string {
                    return `Hi, I'm ${this.name} and I'm ${String(this.age)} years old.`;
                }
            }

            const instance = new Person("Alice", 30);
            const copiedInstance = plugin(instance, []);

            expect(copiedInstance).not.toBe(instance);
            expect(copiedInstance.getGreeting()).toBe(
                "Hi, I'm Alice and I'm 30 years old.",
            );
        });
        test("Should keep prototype intact when called on class instances by checking instanceof", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const plugin = withPluginFactory(enhance);

            class Animal {
                constructor(public species: string) {}

                getDescription(): string {
                    return `A ${this.species}`;
                }

                getSound(): string {
                    switch (this.species) {
                        case "dog":
                            return "bark";
                        case "cat":
                            return "meow";
                        default:
                            return "unknown";
                    }
                }
            }

            const instance = new Animal("dog");
            const copiedInstance = plugin(instance, []);

            expect(copiedInstance).toBeInstanceOf(Animal);
            expect(copiedInstance.getDescription()).toBe("A dog");
            expect(copiedInstance.getSound()).toBe("bark");
        });
        test("Should copy the class instance", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const plugin = withPluginFactory(enhance);

            class Person {
                constructor(
                    public name: string,
                    public age: number,
                ) {}

                getName(): string {
                    return this.name;
                }

                getAge(): number {
                    return this.age;
                }

                getGreeting(): string {
                    return `Hi, I'm ${this.getName()} and I'm ${String(this.getAge())} years old.`;
                }
            }

            const instance = new Person("Alice", 30);
            const copiedInstance = plugin(instance, []);

            expect(copiedInstance).toEqual(instance);
            expect(copiedInstance.getName()).toBe(instance.getName());
            expect(copiedInstance.getAge()).toBe(instance.getAge());
            expect(copiedInstance.getGreeting()).toBe(instance.getGreeting());
        });
        test("Should call plugins in reverse order when provided as an array", () => {
            const enhance = vi.fn() as Enhance;
            const withPlugin = withPluginFactory(enhance);

            const obj = {
                method(_value: string): void {},
            };

            const callOrder: Array<number> = [];

            const pluginA: PluginFn<typeof obj> = () => {
                callOrder.push(1);
            };
            const pluginB: PluginFn<typeof obj> = () => {
                callOrder.push(2);
            };
            const pluginC: PluginFn<typeof obj> = () => {
                callOrder.push(3);
            };

            withPlugin(obj, [pluginA, pluginB, pluginC]);

            expect(callOrder).toEqual([3, 2, 1]);
        });
        test("Should execute middleware from first plugin outermost when multiple plugins enhance the same method", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const obj = {
                method(_value: string): string {
                    return "original";
                },
            };

            const executionOrder: Array<string> = [];

            const pluginA: PluginFn<typeof obj> = ({ enhance: enhanceFn }) => {
                enhanceFn("method", ({ args, next }) => {
                    executionOrder.push("middlewareA before");
                    const result = next(args);
                    executionOrder.push("middlewareA after");
                    return result;
                });
            };

            const pluginB: PluginFn<typeof obj> = ({ enhance: enhanceFn }) => {
                enhanceFn("method", ({ args, next }) => {
                    executionOrder.push("middlewareB before");
                    const result = next(args);
                    executionOrder.push("middlewareB after");
                    return result;
                });
            };

            const enhanced = withPlugin(obj, [pluginA, pluginB]);
            enhanced.method("test");

            expect(executionOrder).toEqual([
                "middlewareA before",
                "middlewareB before",
                "middlewareB after",
                "middlewareA after",
            ]);
        });
        test("Should apply middleware to every object literal method when no field is passed", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                count: 0,
                methodA(_value: string): string {
                    return "a";
                },
                methodB(_value: string): string {
                    return "b";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn(middlewareA);
            };

            const enhancedInstance = withPlugin(objectLiteral, plugin);

            expect(enhancedInstance.methodA("value")).toBe("a");
            expect(enhancedInstance.methodB("value")).toBe("b");
            expect(enhancedInstance.count).toBe(0);
            expect(middlewareA.mock.calls.map(([args]) => args.name)).toEqual([
                "methodA",
                "methodB",
            ]);
        });
        test("Should apply middleware to every instance method and skip JS private instance members when no field is passed", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            class Test {
                #secret = "secret";

                #hidden(): string {
                    return this.#secret;
                }

                methodA(): string {
                    return "a";
                }

                methodB(): string {
                    return "b";
                }

                reveal(): string {
                    return this.#hidden();
                }
            }
            const instance = new Test();

            const middlewareA = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            const plugin: PluginFn<Test> = ({ enhance: enhanceFn }) => {
                enhanceFn(middlewareA);
            };

            const enhancedInstance = withPlugin(instance, plugin);

            expect(enhancedInstance.methodA()).toBe("a");
            expect(enhancedInstance.methodB()).toBe("b");
            expect(enhancedInstance.reveal()).toBe("secret");
            expect(middlewareA.mock.calls.map(([args]) => args.name)).toEqual([
                "methodA",
                "methodB",
                "reveal",
            ]);
        });
        test("Should apply middleware to every static method and skip JS private static members when no field is passed", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            // eslint-disable-next-line @typescript-eslint/no-extraneous-class
            class Test {
                static #secret = "secret";

                static #hidden(): string {
                    return Test.#secret;
                }

                static methodA(): string {
                    return "a";
                }

                static methodB(): string {
                    return "b";
                }

                static reveal(): string {
                    return Test.#hidden();
                }
            }

            const middlewareA = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            const plugin: PluginFn<typeof Test> = ({ enhance: enhanceFn }) => {
                enhanceFn(middlewareA);
            };

            const enhancedInstance = withPlugin(Test, plugin);

            expect(enhancedInstance.methodA()).toBe("a");
            expect(enhancedInstance.methodB()).toBe("b");
            expect(enhancedInstance.reveal()).toBe("secret");
            expect(middlewareA.mock.calls.map(([args]) => args.name)).toEqual([
                "methodA",
                "methodB",
                "reveal",
            ]);
        });
        test("Should apply middleware to static methods inherited from a parent class and skip the parent's private static members when no field is passed", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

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

            const middlewareA = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            const plugin: PluginFn<typeof Child> = ({ enhance: enhanceFn }) => {
                enhanceFn(middlewareA);
            };

            const enhancedInstance = withPlugin(Child, plugin);

            expect(enhancedInstance.childMethod()).toBe("child");
            expect(enhancedInstance.parentMethod()).toBe("parent");
            expect(enhancedInstance.parentReveal()).toBe("secret");
            expect(
                middlewareA.mock.calls.map(([args]) => args.name).sort(),
            ).toEqual(["childMethod", "parentMethod", "parentReveal"]);
        });
        test("Should apply middleware to instance methods inherited from a parent class and skip the parent's private instance members when no field is passed", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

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

            const middlewareA = vi.fn<MiddlewareFn>(({ args, next }) =>
                next(args),
            );

            const plugin: PluginFn<Child> = ({ enhance: enhanceFn }) => {
                enhanceFn(middlewareA);
            };

            const enhancedInstance = withPlugin(instance, plugin);

            expect(enhancedInstance.childMethod()).toBe("child");
            expect(enhancedInstance.parentMethod()).toBe("parent");
            expect(enhancedInstance.parentReveal()).toBe("secret");
            expect(
                middlewareA.mock.calls.map(([args]) => args.name).sort(),
            ).toEqual(["childMethod", "parentMethod", "parentReveal"]);
        });
        test("Should enhance a method identified by a string field when applying plugin", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                "method-a"(_value: string): string {
                    return "string";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn("method-a", middlewareA);
            };

            const enhancedInstance = withPlugin(objectLiteral, plugin);

            expect(enhancedInstance["method-a"]("value")).toBe("string");
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "method-a",
            });
        });
        test("Should enhance a method identified by a numeric field when applying plugin", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                1(_value: string): string {
                    return "number";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn(1, middlewareA);
            };

            const enhancedInstance = withPlugin(objectLiteral, plugin);

            expect(enhancedInstance[1]("value")).toBe("number");
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "1",
            });
        });
        test("Should enhance a method identified by a symbol field when applying plugin", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const methodKey = Symbol("methodKey");
            const objectLiteral = {
                [methodKey](_value: string): string {
                    return "symbol";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn(methodKey, middlewareA);
            };

            const enhancedInstance = withPlugin(objectLiteral, plugin);

            expect(enhancedInstance[methodKey]("value")).toBe("symbol");
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "[methodKey]",
            });
        });
        test("Should apply plugins to the instance passed to the curried form", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            const objectLiteral = {
                count: 0,
                method(_value: string): string {
                    return "original";
                },
            };

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            const plugin: PluginFn<typeof objectLiteral> = ({
                enhance: enhanceFn,
            }) => {
                enhanceFn("method", middlewareA);
            };

            const configure = withPlugin<typeof objectLiteral>(plugin);
            const enhancedInstance = configure(objectLiteral);

            expect(enhancedInstance).not.toBe(objectLiteral);
            expect(objectLiteral.method("value")).toBe("original");
            expect(enhancedInstance.method("value")).toBe("original");
            expect(enhancedInstance.count).toBe(0);
            expect(middlewareA).toHaveBeenCalledExactlyOnceWith({
                args: ["value"],
                next: expect.any(Function) as NextFn<[value: string], string>,
                name: "method",
            });
        });
        test("Should apply plugins to every instance the curried form is called with", () => {
            const use = useFactory();
            const enhance = enhanceFactory(use);
            const withPlugin = withPluginFactory(enhance);

            class Test {
                method(_value: string): string {
                    return "original";
                }
            }

            const middlewareA = vi.fn<MiddlewareFn<[value: string], string>>(
                ({ args, next }) => next(args),
            );

            const plugin: PluginFn<Test> = ({ enhance: enhanceFn }) => {
                enhanceFn("method", middlewareA);
            };

            const configure = withPlugin<Test>(plugin);
            const firstInstance = new Test();
            const secondInstance = new Test();

            const firstEnhanced = configure(firstInstance);
            const secondEnhanced = configure(secondInstance);

            expect(firstEnhanced).not.toBe(firstInstance);
            expect(secondEnhanced).not.toBe(secondInstance);
            expect(firstEnhanced.method("value")).toBe("original");
            expect(secondEnhanced.method("value")).toBe("original");
            expect(firstInstance.method("value")).toBe("original");
            expect(secondInstance.method("value")).toBe("original");
            expect(middlewareA).toHaveBeenCalledTimes(2);
        });
        test("Should defer running plugins and apply them in reverse order when the curried form receives an array", () => {
            const enhance = vi.fn() as Enhance;
            const withPlugin = withPluginFactory(enhance);

            const obj = {
                method(_value: string): void {},
            };

            const callOrder: Array<number> = [];

            const pluginA: PluginFn<typeof obj> = () => {
                callOrder.push(1);
            };
            const pluginB: PluginFn<typeof obj> = () => {
                callOrder.push(2);
            };

            const configure = withPlugin<typeof obj>([pluginA, pluginB]);

            expect(callOrder).toEqual([]);

            configure(obj);

            expect(callOrder).toEqual([2, 1]);
        });
    },
);
