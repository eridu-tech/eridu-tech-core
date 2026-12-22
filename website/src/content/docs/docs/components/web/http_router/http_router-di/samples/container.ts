import { Container } from "eridu-tech/di";
import { EagerContainerAdapter } from "eridu-tech/di/eager-container-adapter";
import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import {
    ProxyHttpRouter,
    bindHttpFactory,
    bindHttpMiddlewareFactory,
    defaultHttpRouterAdapter,
    httpRouterProvider,
} from "eridu-tech/http-router";

export const container = new Container({ adapter: new EagerContainerAdapter() });

export const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);

export const { httpRouter: httpRouterToken } = container.registerProvider(
    httpRouterProvider({
        router: defaultHttpRouterAdapter(),
        executionContext,
    }),
);

await container.init();

export const router = new ProxyHttpRouter({
    get: () => {
        return container.resolveOrFail(httpRouterToken);
    },
});

export const bindHttp = bindHttpFactory(container);

export const bindHttpMiddleware = bindHttpMiddlewareFactory(container);
