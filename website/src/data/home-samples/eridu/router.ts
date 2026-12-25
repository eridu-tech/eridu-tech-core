import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";

import { executionContext } from "./execution-context.js";

export const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext,
});
