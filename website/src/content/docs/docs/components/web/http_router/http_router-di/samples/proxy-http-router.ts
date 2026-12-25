import { ProxyHttpRouter } from "eridu-tech/http-router";

import { container, httpRouterToken } from "./container.js";

export const proxyRouter = new ProxyHttpRouter({
    get: () => container.resolveOrFail(httpRouterToken),
});
