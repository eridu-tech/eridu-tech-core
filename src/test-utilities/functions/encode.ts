/**
 * @internal
 */
export function encode(value: string): Uint8Array<ArrayBuffer> {
    return new TextEncoder().encode(value);
}
