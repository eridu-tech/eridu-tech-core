import { describe, expect, test, vi } from "vite-plus/test";

import { copyObj } from "@/utilities/impl/core/functions/copy-obj.js";

describe("function: copyObj", { tags: ["Impl", "Utilities"] }, () => {
    test("Should return false for referential equality for object literals", () => {
        const obj = { a: 1, b: "hello", c: true };
        const copiedObj = copyObj(obj);

        expect(copiedObj).not.toBe(obj);
    });
    test("Should copy the object literal", () => {
        const obj = { a: 1, b: "hello", c: true };
        const copiedObj = copyObj(obj);

        expect(copiedObj).toEqual(obj);
    });
    test("Should return false for referential equality for class instances", () => {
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
        const copiedInstance = copyObj(instance);

        expect(copiedInstance).not.toBe(instance);
        expect(copiedInstance.getGreeting()).toBe("Hi, I'm Alice and I'm 30 years old.");
    });
    test("Should keep prototype intact when called on class instances by checking instanceof", () => {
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
        const copiedInstance = copyObj(instance);

        expect(copiedInstance).toBeInstanceOf(Animal);
        expect(copiedInstance.getDescription()).toBe("A dog");
        expect(copiedInstance.getSound()).toBe("bark");
    });
    test("Should copy the class instance", () => {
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
        const copiedInstance = copyObj(instance);

        expect(copiedInstance).toEqual(instance);
        expect(copiedInstance.getName()).toBe(instance.getName());
        expect(copiedInstance.getAge()).toBe(instance.getAge());
        expect(copiedInstance.getGreeting()).toBe(instance.getGreeting());
    });
    test("Should copy direct class methods but not inherited ones", () => {
        class Parent {
            getParentName(): string {
                return "parent";
            }
        }

        class Child extends Parent {
            getChildName(): string {
                return "child";
            }
        }

        const instance = new Child();
        const copiedInstance = copyObj(instance);

        expect(Object.hasOwn(copiedInstance, "getChildName")).toBe(true);
        expect(Object.hasOwn(copiedInstance, "getParentName")).toBe(false);
        expect(copiedInstance.getChildName()).toBe("child");
        expect(copiedInstance.getParentName()).toBe("parent");
    });
    test("Should keep a method redefined on the original instance working on the copy", () => {
        class Counter {
            #count = 0;

            increment(): number {
                this.#count += 1;
                return this.#count;
            }
        }

        const instance = new Counter();
        const spy = vi.spyOn(instance, "increment");
        const copiedInstance = copyObj(instance);

        expect(copiedInstance).not.toBe(instance);
        expect(copiedInstance.increment()).toBe(1);
        expect(spy).toHaveBeenCalledOnce();
    });
    test("Should use a method redefined on the original instance after copying", () => {
        class Counter {
            #count = 0;

            increment(): number {
                this.#count += 1;
                return this.#count;
            }
        }

        const instance = new Counter();
        const copiedInstance = copyObj(instance);
        const spy = vi.spyOn(instance, "increment");

        expect(copiedInstance.increment()).toBe(1);
        expect(spy).toHaveBeenCalledOnce();
    });
    test("Should keep using the member captured at copy time after it is restored", () => {
        class Counter {
            #count = 0;

            increment(): number {
                this.#count += 1;
                return this.#count;
            }
        }

        const instance = new Counter();
        const spy = vi.spyOn(instance, "increment");
        const copiedInstance = copyObj(instance);
        spy.mockRestore();

        expect(copiedInstance.increment()).toBe(1);
        expect(spy).toHaveBeenCalledOnce();
    });
});
