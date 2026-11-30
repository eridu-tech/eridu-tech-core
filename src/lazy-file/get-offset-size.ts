/**
 * @module LazyFile
 */

/**
 * @internal
 */
export function normalizeSliceIndex(
    index: number,
    totalByteLength: number,
): number {
    if (index < 0) {
        return Math.max(totalByteLength + index, 0);
    }
    return Math.min(index, totalByteLength);
}

/**
 * @internal
 */
export function getOffsetSize(
    totalByteLength: number,
    start: number,
    end: number | undefined,
): number {
    const normalizedStart = normalizeSliceIndex(start, totalByteLength);
    const normalizedEnd = normalizeSliceIndex(
        end ?? totalByteLength,
        totalByteLength,
    );
    return Math.max(normalizedEnd - normalizedStart, 0);
}
