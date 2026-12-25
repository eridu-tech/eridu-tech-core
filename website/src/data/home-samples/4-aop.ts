import { UserService } from "./3-service.js";
import { withCache, withInvalidation } from "./eridu/hooks.js";

import type { PluginFn } from "eridu-tech/middleware/contracts";

export const enhanceUserService: PluginFn<UserService> = ({ enhance, instance }) => {
    enhance(instance, "get", [
        withCache({
            key: ([userId]: [string]) => userId,
        }),
    ]);
    enhance(instance, "delete", [
        withInvalidation({
            key: ([userId]: [string]) => userId,
        }),
    ]);
};
