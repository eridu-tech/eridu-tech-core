import { ContextSerdeTransformer } from "@/execution-context/implementations/derivables/make-serializable-factory/context-serde-transformer.js";
import { CORE, resolveOneOrMore } from "@/utilities/_module-exports.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @group Derivables
 * IMPORT_PATH: `"eridu-tech/execution-context"`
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
