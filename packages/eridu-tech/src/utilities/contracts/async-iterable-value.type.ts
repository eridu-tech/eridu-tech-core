export type IterableValue<TInput = unknown> = Iterable<TInput> | ArrayLike<TInput>;

export type AsyncIterableValue<TInput = unknown> = IterableValue<TInput> | AsyncIterable<TInput>;
