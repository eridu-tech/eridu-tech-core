import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRouter } from "eridu-tech/http-router";
import { PatternRouter } from "hono/router/pattern-router";

new HttpRouter({
    router: new PatternRouter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});
