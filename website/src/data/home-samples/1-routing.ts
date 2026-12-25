import { userControllerToken } from "./5-di.js";
import { router, bindHttp } from "./eridu/_module.js";

router
    .endpoint({
        url: "/users/:id",
        method: "GET",
        handler: bindHttp(userControllerToken, "get"),
    })
    .endpoint({
        url: "/users/:id",
        method: "DELETE",
        handler: bindHttp(userControllerToken, "delete"),
    });
