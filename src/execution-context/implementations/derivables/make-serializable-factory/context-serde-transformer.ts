/**
 * @module ExecutionContext
 */

import { isContextToken } from "@/execution-context/implementations/derivables/make-serializable-factory/is-context-token.js";
import { UnexpectedError } from "@/utilities/_module-exports.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { ISerdeTransformer } from "@/serde/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * Serialized form of a serializable {@link ContextToken}.
 *
 * @internal
 */
export type SerializableContextToken = {
    version: "1";
    contextKey: string;
};

/**
 * Serde transformer that resolves serializable context tokens by label.
 *
 * @internal
 */
export class ContextSerdeTransformer implements ISerdeTransformer<
    ContextToken,
    SerializableContextToken
> {
    readonly #map = new Map<string, ContextToken>();

    constructor(map = new Map<string, ContextToken>()) {
        this.#map = map;
    }

    register(contextToken: ContextToken): void {
        const symbolDescription = contextToken.contextKey.description;
        if (symbolDescription === undefined) {
            throw UnexpectedError.create(
                "Context token symbol must have a description",
            );
        }

        if (this.#map.has(symbolDescription)) {
            return;
        }
        this.#map.set(symbolDescription, contextToken);
    }

    get name(): OneOrMore<string> {
        return "contextToken";
    }

    isApplicable(value: unknown): value is ContextToken {
        if (!isContextToken(value)) {
            return false;
        }

        const symbolDescription = value.contextKey.description;
        if (symbolDescription === undefined) {
            throw UnexpectedError.create(
                "Context token symbol must have a description",
            );
        }

        return (
            isContextToken(value) &&
            value.serializable &&
            this.#map.has(symbolDescription)
        );
    }

    deserialize(serializedValue: SerializableContextToken): ContextToken {
        const contextToken = this.#map.get(serializedValue.contextKey);
        if (contextToken === undefined) {
            throw UnexpectedError.create(
                `Serialized context token "${serializedValue.contextKey}" is not registered`,
            );
        }
        return contextToken;
    }

    serialize(deserializedValue: ContextToken): SerializableContextToken {
        const symbolDescription = deserializedValue.contextKey.description;
        if (symbolDescription === undefined) {
            throw UnexpectedError.create(
                "Context token symbol must have a description",
            );
        }

        return {
            version: "1",
            contextKey: symbolDescription,
        };
    }
}
