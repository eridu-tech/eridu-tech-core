import { describe, test, expect } from "vite-plus/test";

import { isAsyncIterable } from "@/utilities/impl/core/functions/is-async-iterable.js";
import { iterableToAsyncIterable } from "@/utilities/impl/core/functions/iterable-to-async-iterable.js";

describe("function: iterableToAsyncIterable", { tags: ["Impl", "Utilities"] }, () => {
    test("Should convert Iterable to AsyncIterable", () => {
        const iterable: Iterable<unknown> = {
            *[Symbol.iterator](): Iterator<unknown> {
                yield 1;
                yield 2;
            },
        };

        const result = isAsyncIterable(iterableToAsyncIterable(iterable));

        expect(result).toBe(true);
    });
});
