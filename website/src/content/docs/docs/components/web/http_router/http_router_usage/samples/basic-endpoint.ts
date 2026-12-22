import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { HttpRes, HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";

const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});

router.endpoint({
    url: "/hello",
    method: ["GET"],
    handler: async () => {
        return HttpRes.text("Hello World");
    },
});
