import type {
    IAsyncInitizable,
    IAsyncDeinitizable,
} from "@/utilities/contracts/_module-exports.js";

/**
 * @internal
 */
export type ITestServer<TSettings> = IAsyncInitizable &
    IAsyncDeinitizable & {
        getSettings(): TSettings;
    };
