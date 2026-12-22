import { container } from "./container.js";

import type { HttpMiddleware } from "eridu-tech/http-router/contracts";

export const requestLogToken = container.registerValue<HttpMiddleware>({
    label: "requestLog",
    value: {
        async invoke({ next, req }) {
            console.log(`${req.method} ${req.url}`);
            return next();
        },
    },
});
