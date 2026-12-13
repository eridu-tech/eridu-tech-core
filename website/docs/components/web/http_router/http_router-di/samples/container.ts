import { Container } from "eridu-tech/di";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    HttpRouter,
    bindHttpFactory,
    bindHttpMiddlewareFactory,
    defaultHttpRouterAdapter,
} from "eridu-tech/http-router";

const executionContext = new ExecutionContext(new AlsExecutionContextAdapter());

export const container = new Container({ executionContext });

export const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext,
});

export const bindHttp = bindHttpFactory(container);

export const bindHttpMiddleware = bindHttpMiddlewareFactory(container);
