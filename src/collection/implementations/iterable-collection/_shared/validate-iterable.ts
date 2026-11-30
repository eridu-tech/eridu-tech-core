/**
 * @module Collection
 */
import { validateSync, ValidationError } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * @internal
 */
export class ValidateIterable<TInput, TOutput> implements Iterable<TOutput> {
    readonly #iterable: Iterable<TInput>;
    readonly #schema: StandardSchemaV1<TInput, TOutput>;

    constructor(
        iterable: Iterable<TInput>,
        schema: StandardSchemaV1<TInput, TOutput>,
    ) {
        this.#iterable = iterable;
        this.#schema = schema;
    }

    *[Symbol.iterator](): Iterator<TOutput> {
        for (const item of this.#iterable) {
            try {
                yield validateSync(this.#schema, item);
            } catch (error: unknown) {
                if (!(error instanceof ValidationError)) {
                    throw error;
                }
            }
        }
    }
}
