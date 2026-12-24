export type UndefinedToNull<T> = Exclude<T, undefined> | (undefined extends T ? null : never);
