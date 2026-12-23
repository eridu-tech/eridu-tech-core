/**
 * @module Utilities
 */

import type { WaitUntil } from "@/utilities/contracts/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/utilities"`
 * @group Utilities
 */
export const defaultWaitUntil: WaitUntil = (promise) => {
    promise.then(
        () => {},
        (error: unknown) => {
            console.error("Unhandled promise rejection:", error);
        },
    );
};
