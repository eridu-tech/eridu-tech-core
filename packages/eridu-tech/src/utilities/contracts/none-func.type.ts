export type NoneFunc<TType> = Exclude<TType, (...args: Array<unknown>) => unknown>;
