/**
 * @internal
 */
export async function collectAsync<TValue>(
    iterable: AsyncIterable<TValue>,
): Promise<Array<TValue>> {
    const values: Array<TValue> = [];
    for await (const value of iterable) {
        values.push(value);
    }
    return values;
}
