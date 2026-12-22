import { bindHttp, router } from "./container.js";
import { usersControllerToken } from "./users-controller.js";

router.group("/api", () => {
    router.endpoint({
        url: "/users/:id",
        method: ["GET"],
        handler: bindHttp(usersControllerToken, "getUser"),
    });
});
