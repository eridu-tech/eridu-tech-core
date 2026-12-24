import type { WaitUntil } from "@/utilities/contracts/_module-exports.js";

/**
 *
 *
 */
export const defaultWaitUntil: WaitUntil = (promise) => {
    promise.then(
        () => {},
        (error: unknown) => {
            console.error("Unhandled promise rejection:", error);
        },
    );
};
