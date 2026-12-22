import { router, bindHttp } from "./eridu/_module.js";
import { userControllerToken } from "./5-di.js";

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
