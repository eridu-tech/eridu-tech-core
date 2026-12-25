import { describe, expect, test } from "vite-plus/test";

import { arrayLikeToIterable } from "@/utilities/impl/core/functions/array-like-to-iterable.js";
import { isIterable } from "@/utilities/impl/core/functions/is-iterable.js";

describe("function: arrayLikeToIterable", { tags: ["Impl", "Utilities"] }, () => {
    test("Should convert ArrayLike to Iterable", () => {
        const arrayLike: ArrayLike<unknown> = {
            0: "a",
            1: "b",
            2: "c",
            length: 3,
        };

        const result = isIterable(arrayLikeToIterable(arrayLike));

        expect(result).toBe(true);
    });
});
