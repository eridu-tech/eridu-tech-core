import {
    ProxyHttpRouter,
    bindHttpFactory,
    bindHttpMiddlewareFactory,
} from "eridu-tech/http-router";

import { container } from "./container.js";
import { httpRouterToken } from "./http-providers.js";

export const router = new ProxyHttpRouter({
    get: () => container.resolveOrFail(httpRouterToken),
});

export const bindHttp = bindHttpFactory(container);
export const bindHttpMiddleware = bindHttpMiddlewareFactory(container);

await container.init();
