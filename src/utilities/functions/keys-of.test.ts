import { describe, expect, test } from "vitest";

import { keysOf } from "@/utilities/functions/keys-of.js";

describe("function: keysOf", { tags: ["Utilities"] }, () => {
    test("Should collect every field of an object literal, including non-function members", () => {
        const objectLiteral = {
            count: 0,
            label: "label",
            methodA(): string {
                return "a";
            },
            methodB(): string {
                return "b";
            },
        };

        expect(keysOf(objectLiteral)).toEqual([
            "count",
            "label",
            "methodA",
            "methodB",
        ]);
    });
    test("Should collect own fields, accessors and inherited methods while skipping the constructor", () => {
        class Test {
            count = 1;

            get description(): string {
                return "description";
            }

            methodA(): string {
                return "a";
            }

            methodB(): string {
                return "b";
            }
        }

        expect(keysOf(new Test())).toEqual([
            "count",
            "description",
            "methodA",
            "methodB",
        ]);
    });
    test("Should collect fields inherited from a parent class", () => {
        class Parent {
            parentMethod(): string {
                return "parent";
            }
        }

        class Child extends Parent {
            childMethod(): string {
                return "child";
            }
        }

        expect(keysOf(new Child()).sort()).toEqual([
            "childMethod",
            "parentMethod",
        ]);
    });
    test("Should collect static fields and skip Function.prototype members", () => {
        // eslint-disable-next-line @typescript-eslint/no-extraneous-class
        class Test {
            static count = 1;

            static methodA(): string {
                return "a";
            }

            static methodB(): string {
                return "b";
            }
        }

        expect(keysOf(Test).sort()).toEqual([
            "count",
            "length",
            "methodA",
            "methodB",
            "name",
            "prototype",
        ]);
    });
    test("Should skip JS private instance and static members", () => {
        class Test {
            static #staticSecret = "secret";

            #secret = "secret";

            #hiddenInstance(): string {
                return this.#secret;
            }

            static #hiddenStatic(): string {
                return Test.#staticSecret;
            }

            instanceMethod(): string {
                return this.#hiddenInstance();
            }

            static staticMethod(): string {
                return Test.#hiddenStatic();
            }
        }

        const instance = new Test();

        expect(keysOf(instance)).toEqual(["instanceMethod"]);
        expect(keysOf(Test).sort()).toEqual([
            "length",
            "name",
            "prototype",
            "staticMethod",
        ]);
    });
    test("Should collect symbol and numeric field keys", () => {
        const fieldKey = Symbol("fieldKey");
        const objectLiteral = {
            // eslint-disable-next-line @typescript-eslint/naming-convention
            1(_value: string): string {
                return "number";
            },
            [fieldKey](_value: string): string {
                return "symbol";
            },
        };

        expect(keysOf(objectLiteral)).toEqual(["1", fieldKey]);
    });
    test("Should collect non-enumerable fields", () => {
        const objectLiteral: Record<string, unknown> = {};
        Object.defineProperty(objectLiteral, "quiet", {
            value: "quiet",
            enumerable: false,
        });

        expect(keysOf(objectLiteral)).toEqual(["quiet"]);
    });
    test("Should report a field once when it is defined on both the instance and the prototype", () => {
        class Test {
            method(): string {
                return "prototype";
            }
        }

        const instance = new Test();
        Object.defineProperty(instance, "method", {
            value(): string {
                return "own";
            },
            enumerable: true,
            configurable: true,
            writable: true,
        });

        expect(keysOf(instance)).toEqual(["method"]);
    });
    test("Should omit getters and setters only when excludeAccessors is true", () => {
        class Test {
            value = 1;

            get readable(): number {
                return this.value;
            }

            set writable(value: number) {
                this.value = value;
            }

            method(): number {
                return this.value;
            }
        }

        expect(keysOf(new Test())).toEqual([
            "value",
            "readable",
            "writable",
            "method",
        ]);
        expect(keysOf(new Test(), true)).toEqual(["value", "method"]);
    });
    test("Should omit an own accessor that shadows an inherited method when excludeAccessors is true", () => {
        class Test {
            method(): string {
                return "prototype";
            }
        }

        const instance = new Test();
        Object.defineProperty(instance, "method", {
            get: () => "accessor",
            configurable: true,
        });

        expect(keysOf(instance)).toEqual(["method"]);
        expect(keysOf(instance, true)).toEqual([]);
    });
});
