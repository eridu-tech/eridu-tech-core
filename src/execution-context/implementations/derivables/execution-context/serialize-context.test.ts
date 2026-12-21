import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { serializeContext } from "@/execution-context/implementations/derivables/execution-context/serialize-context.js";
import { makeSerializableFactory } from "@/execution-context/implementations/derivables/make-serializable-factory/make-serializable-factory.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/super-json-serde.js";

describe(
    "function: serializeContext",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        test("Should return an empty array for an empty context", () => {
            const context = new Context();

            expect(serializeContext(context)).toEqual([]);
        });

        test("Should return only serializable entries in iteration order", () => {
            const context = new Context();
            const makeSerializable = makeSerializableFactory(
                new SuperJsonSerde(),
            );
            const firstToken = makeSerializable(contextToken<string>("first"));
            const nonSerializableToken = contextToken<string>("local");
            const secondToken = makeSerializable(
                contextToken<number>("second"),
            );
            context.put(firstToken, "value");
            context.put(nonSerializableToken, "local-value");
            context.put(secondToken, 2);

            expect(serializeContext(context)).toEqual([
                [firstToken, "value"],
                [secondToken, 2],
            ]);
        });

        test("Should keep serializable entries with falsy values", () => {
            const context = new Context();
            const makeSerializable = makeSerializableFactory(
                new SuperJsonSerde(),
            );
            const emptyToken = makeSerializable(contextToken<string>("empty"));
            const zeroToken = makeSerializable(contextToken<number>("zero"));
            const falseToken = makeSerializable(contextToken<boolean>("false"));
            context.put(emptyToken, "");
            context.put(zeroToken, 0);
            context.put(falseToken, false);

            expect(serializeContext(context)).toEqual([
                [emptyToken, ""],
                [zeroToken, 0],
                [falseToken, false],
            ]);
        });
    },
);
