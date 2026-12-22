import { bindHttp, bindHttpMiddleware, router } from "./container.js";
import { requestLogToken } from "./middleware.js";
import { usersControllerToken } from "./users-controller.js";

router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    middlewares: (builder) => builder.use(bindHttpMiddleware(requestLogToken)),
    handler: bindHttp(usersControllerToken, "getUser"),
});
