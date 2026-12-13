import { HttpRouter, ProxyHttpRouter } from "eridu-tech/http-router";
import { container } from "./container.js";

export const proxyRouter = new ProxyHttpRouter({
    get: () => container.resolveOrFail(HttpRouter),
});
