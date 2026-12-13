import { PluginFn } from "eridu-tech/middleware/contracts";
import { withCache, withInvalidation } from "./eridu/_module";
import { UserService } from "./3-service";

export const enhanceUserService: PluginFn<UserService> = ({
    enhance,
    instance,
}) => {
    enhance(instance, "get", [
        withCache({
            key: ([userId]) => userId,
        }),
    ]);
    enhance(instance, "delete", [
        withInvalidation({
            key: ([userId]) => userId,
        }),
    ]);
};
