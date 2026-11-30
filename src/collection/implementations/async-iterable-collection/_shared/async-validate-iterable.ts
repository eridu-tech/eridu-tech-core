/**
 * @module Collection
 */
import { validate, ValidationError } from "@/utilities/_module-exports.js";

import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * @internal
 */
export class AsyncValidateIterable<
    TInput,
    TOutput,
> implements AsyncIterable<TOutput> {
    readonly #iterable: AsyncIterable<TInput>;
    readonly #schema: StandardSchemaV1<TInput, TOutput>;

    constructor(
        iterable: AsyncIterable<TInput>,
        schema: StandardSchemaV1<TInput, TOutput>,
    ) {
        this.#iterable = iterable;
        this.#schema = schema;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<TOutput> {
        for await (const item of this.#iterable) {
            try {
                yield await validate(this.#schema, item);
            } catch (error: unknown) {
                if (!(error instanceof ValidationError)) {
                    throw error;
                }
            }
        }
    }
}
