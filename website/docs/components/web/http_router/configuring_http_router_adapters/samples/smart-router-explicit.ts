import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRouter } from "eridu-tech/http-router";
import { SmartRouter } from "hono/router/smart-router";
import { RegExpRouter } from "hono/router/reg-exp-router";
import { TrieRouter } from "hono/router/trie-router";

new HttpRouter({
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
    router: new SmartRouter({
        routers: [new RegExpRouter(), new TrieRouter()],
    }),
});
