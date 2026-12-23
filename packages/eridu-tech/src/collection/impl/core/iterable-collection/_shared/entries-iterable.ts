/**
 * @module Collection
 */

/**
 * @internal
 */
export class EntriesIterable<TInput> implements Iterable<[number, TInput]> {
    #iterable: Iterable<TInput>;

    constructor(iterable: Iterable<TInput>) {
        this.#iterable = iterable;
    }

    *[Symbol.iterator](): Iterator<[number, TInput]> {
        let index = 0;
        for (const item of this.#iterable) {
            yield [index, item];
            index++;
        }
    }
}
