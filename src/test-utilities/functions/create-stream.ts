/**
 * @internal
 */
export function createStream<TValue = Uint8Array>(
    ...values: Array<TValue>
): AsyncIterable<TValue> {
    return {
        async *[Symbol.asyncIterator](): AsyncIterator<TValue> {
            for (const value of values) {
                yield Promise.resolve(value);
            }
        },
    };
}
