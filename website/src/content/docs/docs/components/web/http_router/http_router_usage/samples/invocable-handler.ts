import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

import type {
    IHttpHandlerObject,
    HttpHandlerArgs,
    IHttpRes,
} from "eridu-tech/http-router/contracts";

class GreetingHandler implements IHttpHandlerObject {
    constructor(private readonly greeting: string) {}

    invoke(_args: HttpHandlerArgs): IHttpRes {
        return HttpRes.text(this.greeting);
    }
}

router.endpoint({
    url: "/greet",
    method: ["GET"],
    handler: new GreetingHandler("Hello from a class handler!"),
});
