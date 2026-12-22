import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRouter } from "eridu-tech/http-router";
import { TrieRouter } from "hono/router/trie-router";

new HttpRouter({
    router: new TrieRouter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});
