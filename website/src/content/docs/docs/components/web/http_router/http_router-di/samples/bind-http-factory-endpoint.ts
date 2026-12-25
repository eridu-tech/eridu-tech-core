import { bindHttp, router } from "./proxy-http-router.js";
import { usersControllerToken } from "./users-controller.js";

router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: bindHttp(usersControllerToken, "getUser"),
});
