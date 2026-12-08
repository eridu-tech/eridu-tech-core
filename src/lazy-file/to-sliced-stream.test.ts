/**
 * @module LazyFile
 */

import { describe, expect, test, vi } from "vitest";

import { ToSlicedStream } from "@/lazy-file/to-sliced-stream.js";
import {
    createStream,
    resolveStream,
} from "@/test-utilities/functions/_module.js";

const TOTAL_BYTE_LENGTH = 10;

describe(
    "class: ToSlicedStream",
    { tags: ["Memory", "Implementations", "LazyFile"] },
    () => {
        describe("when start and end are within the content", () => {
            test("Should return the whole content when end is omitted", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    0,
                    undefined,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
                );
            });

            test("Should select the range across chunk boundaries", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    3,
                    7,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([3, 4, 5, 6]),
                );
            });

            test("Should select a range inside a single chunk", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    1,
                    3,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([1, 2]),
                );
            });

            test("Should select a single byte", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    4,
                    5,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([4]),
                );
            });

            test("Should select the last byte when start is size - 1", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    9,
                    undefined,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([9]),
                );
            });

            test("Should return no bytes when start equals size", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    TOTAL_BYTE_LENGTH,
                    undefined,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array(0),
                );
            });

            test("Should return no bytes when start equals end", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    4,
                    4,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array(0),
                );
            });
        });

        describe("when start is negative", () => {
            test("Should treat negative start as an offset from the end", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    -3,
                    undefined,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([7, 8, 9]),
                );
            });

            test("Should support negative start and negative end", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    -5,
                    -2,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([5, 6, 7]),
                );
            });

            test("Should clamp negative start beyond the beginning to 0", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    -20,
                    undefined,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
                );
            });
        });

        describe("when end is negative", () => {
            test("Should treat negative end as an offset from the end", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    0,
                    -3,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([0, 1, 2, 3, 4, 5, 6]),
                );
            });

            test("Should exclude the byte exactly at negative end", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    -3,
                    -1,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([7, 8]),
                );
            });
        });

        describe("when start or end is outside the content", () => {
            test("Should return no bytes when start is larger than size", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    20,
                    undefined,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array(0),
                );
            });

            test("Should clamp end to the size", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    5,
                    30,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array([5, 6, 7, 8, 9]),
                );
            });

            test("Should return no bytes when end is smaller than start", async () => {
                const stream = new ToSlicedStream(
                    createStream(
                        new Uint8Array([0, 1, 2, 3]),
                        new Uint8Array([4, 5, 6]),
                        new Uint8Array([7, 8, 9]),
                    ),
                    TOTAL_BYTE_LENGTH,
                    3,
                    1,
                );

                await expect(resolveStream(stream)).resolves.toEqual(
                    new Uint8Array(0),
                );
            });
        });

        test("Should not read the source stream when the range is empty", async () => {
            const onRead = vi.fn();
            const source = {
                async *[Symbol.asyncIterator](): AsyncIterator<
                    Uint8Array<ArrayBuffer>
                > {
                    onRead();
                    yield Promise.resolve(new Uint8Array([0]));
                },
            };

            const stream = new ToSlicedStream(source, TOTAL_BYTE_LENGTH, 5, 5);

            await expect(resolveStream(stream)).resolves.toEqual(
                new Uint8Array(0),
            );
            expect(onRead).not.toHaveBeenCalled();
        });
    },
);
