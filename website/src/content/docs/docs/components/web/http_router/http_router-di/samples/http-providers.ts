import { Container } from "eridu-tech/di";
import { EagerContainerAdapter } from "eridu-tech/di/eager-container-adapter";
import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { defaultHttpRouterAdapter, httpBundleProvider } from "eridu-tech/http-router";

const container = new Container({ adapter: new EagerContainerAdapter() });

const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);

// `httpRouter` is the router token and `httpReq` is a ProxyHttpReq that reads
// the active request from the execution context on each access.
export const { httpRouter, httpReq } = container.registerProvider(
    httpBundleProvider({
        router: defaultHttpRouterAdapter(),
        executionContext,
    }),
);

await container.init();
