import type { PluginFn } from "eridu-tech/middleware/contracts";
import { withCache, withInvalidation } from "./eridu/hooks.js";
import { UserService } from "./3-service.js";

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
