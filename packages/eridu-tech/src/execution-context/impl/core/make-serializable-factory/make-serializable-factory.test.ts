import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { makeSerializableFactory } from "@/execution-context/impl/core/make-serializable-factory/make-serializable-factory.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/super-json-serde.adapter.js";
import { UnexpectedError } from "@/utilities/impl/core/_module-exports.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

describe(
    "function: makeSerializableFactory",
    {
        tags: ["Memory", "Core", "Impl", "ExecutionContext"],
    },
    () => {
        test("Should round-trip a token through a serde provided as an iterable", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(new Set([serde]));
            const token = makeSerializable(contextToken<string>("name"));

            expect(serde.deserialize<ContextToken<string>>(serde.serialize(token))).toBe(token);
        });

        test("Should return a function", () => {
            const serde = new SuperJsonSerdeAdapter();

            expect(makeSerializableFactory(serde)).toBeTypeOf("function");
        });

        test("Should return a token copy marked as serializable", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const token = contextToken<string>("name");

            const serializableToken = makeSerializable(token);

            expect(serializableToken).not.toBe(token);
            expect(serializableToken.serializable).toBe(true);
        });

        test("Should preserve contextKey and schema on the returned token", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const schema = z.string();
            const token = contextToken<string>("name", { schema });

            const serializableToken = makeSerializable(token);

            expect(serializableToken.contextKey).toBe(token.contextKey);
            expect(serializableToken.schema).toBe(schema);
        });

        test("Should not mutate the original token", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const token = contextToken<string>("name");

            makeSerializable(token);

            expect(token.serializable).toBe(false);
        });

        test("Should round-trip the returned token through the serde", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const schema = z.string();
            const token = makeSerializable(contextToken<string>("name", { schema }));

            const deserialized = serde.deserialize<ContextToken<string>>(serde.serialize(token));

            expect(deserialized).toBe(token);
            expect(deserialized.contextKey).toBe(token.contextKey);
            expect(deserialized.serializable).toBe(true);
            expect(deserialized.schema).toBe(schema);
        });

        test("Should round-trip tokens across multiple serdes", () => {
            const firstSerde = new SuperJsonSerdeAdapter();
            const secondSerde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory([firstSerde, secondSerde]);
            const token = makeSerializable(contextToken<string>("name"));

            const deserialized = secondSerde.deserialize<ContextToken<string>>(
                firstSerde.serialize(token),
            );

            expect(deserialized).toBe(token);
        });

        test("Should round-trip multiple tokens with different labels", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const nameToken = makeSerializable(contextToken<string>("name"));
            const ageToken = makeSerializable(contextToken<number>("age"));

            expect(serde.deserialize<ContextToken<string>>(serde.serialize(nameToken))).toBe(
                nameToken,
            );
            expect(serde.deserialize<ContextToken<number>>(serde.serialize(ageToken))).toBe(
                ageToken,
            );
        });

        test("Should keep the first registered token when the same label is registered twice", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const token = contextToken<string>("name");

            const firstToken = makeSerializable(token);
            const secondToken = makeSerializable(token);

            expect(serde.deserialize<ContextToken<string>>(serde.serialize(secondToken))).toBe(
                firstToken,
            );
        });

        test("Should throw when the token symbol has no description", () => {
            const serde = new SuperJsonSerdeAdapter();
            const makeSerializable = makeSerializableFactory(serde);
            const token: ContextToken<string> = {
                contextKey: Symbol(),
                serializable: false,
            };

            expect(() => {
                makeSerializable(token);
            }).toThrow(UnexpectedError);
            expect(() => {
                makeSerializable(token);
            }).toThrow("Context token symbol must have a description");
        });
    },
);
