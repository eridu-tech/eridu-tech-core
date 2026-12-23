import { ContextSerdeTransformer } from "@/execution-context/impl/core/make-serializable-factory/context-serde-transformer.js";
import { CORE, resolveOneOrMore } from "@/utilities/impl/core/_module-exports.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Creates a factory that marks context tokens as serializable and registers
 * them with the provided serde(s).
 *
 * Tokens must have unique labels; declare serializable tokens up front and
 * reuse the registered token objects on both sides of serialization.
 *
 * @param serdes - Serde(s) used to register the context token transformer.
 * @returns A function that returns a serializable copy of a token.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 * @group Derivables
 */
export function makeSerializableFactory(serdes: OneOrMore<ISerdeRegister>) {
    const transformer = new ContextSerdeTransformer();
    for (const serde of resolveOneOrMore(serdes)) {
        serde.registerCustom(transformer, CORE);
    }
    return <TType>(contextToken: ContextToken<TType>): ContextToken<TType> => {
        const serializableContextToken: ContextToken<TType> = {
            ...contextToken,
            serializable: true,
        };
        transformer.register(serializableContextToken);
        return serializableContextToken;
    };
}
