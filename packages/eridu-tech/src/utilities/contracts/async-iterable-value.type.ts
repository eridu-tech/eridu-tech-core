/**
 * A synchronous iterable value such as an array, string, or array like object.
 * Collection methods accept it as input and iterate its values.
 *
 * @template TInput - The element type yielded by the iterable.
 */
export type IterableValue<TInput = unknown> = Iterable<TInput> | ArrayLike<TInput>;

/**
 * An asynchronous iterable value that includes synchronous iterable values and {@link AsyncIterable} objects.
 * Async collection methods accept it as input and iterate its values.
 *
 * @template TInput - The element type yielded by the iterable.
 */
export type AsyncIterableValue<TInput = unknown> = IterableValue<TInput> | AsyncIterable<TInput>;
