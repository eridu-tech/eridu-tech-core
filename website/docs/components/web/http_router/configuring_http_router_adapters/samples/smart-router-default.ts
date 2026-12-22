import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";

new HttpRouter({
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
    router: defaultHttpRouterAdapter(),
});
