import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRouter } from "eridu-tech/http-router";
import { RegExpRouter } from "hono/router/reg-exp-router";

new HttpRouter({
    router: new RegExpRouter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});
