import { requestLogToken } from "./middleware.js";
import { bindHttp, bindHttpMiddleware, router } from "./proxy-http-router.js";
import { usersControllerToken } from "./users-controller.js";

router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    middlewares: (builder) => builder.use(bindHttpMiddleware(requestLogToken)),
    handler: bindHttp(usersControllerToken, "getUser"),
});
