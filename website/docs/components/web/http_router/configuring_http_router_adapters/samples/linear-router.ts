import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRouter } from "eridu-tech/http-router";
import { LinearRouter } from "hono/router/linear-router";

new HttpRouter({
    router: new LinearRouter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});
