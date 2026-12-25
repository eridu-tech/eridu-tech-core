/**
 * A string union that still accepts any string while keeping IntelliSense suggestions for known literals.
 *
 * @template TStrLiterals - The known string literal values.
 */
export type StrIntellisense<TStrLiterals extends string> = TStrLiterals | (string & {});
