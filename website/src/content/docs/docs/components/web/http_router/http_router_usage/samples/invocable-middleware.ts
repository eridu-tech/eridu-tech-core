import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

import type {
    HttpMiddlewareArgs,
    IHttpMiddlewareObject,
    IHttpRes,
} from "eridu-tech/http-router/contracts";

class AuthMiddleware implements IHttpMiddlewareObject {
    constructor(private readonly apiKey: string) {}

    async invoke(args: HttpMiddlewareArgs): Promise<IHttpRes> {
        const { req, next } = args;
        const authHeader = req.headers()["authorization"];
        if (authHeader !== `Bearer ${this.apiKey}`) {
            return HttpRes.create().setStatus(401).setBody("Unauthorized");
        }
        return await next();
    }
}

router.use(new AuthMiddleware("sk-1234"));
