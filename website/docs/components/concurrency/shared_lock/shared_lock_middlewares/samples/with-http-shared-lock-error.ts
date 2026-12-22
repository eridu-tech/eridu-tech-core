import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { LimitReachedReaderSemaphoreError } from "eridu-tech/shared-lock/contracts";
import { withHttpSharedLockError } from "eridu-tech/shared-lock/middlewares";

const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});

router.use(withHttpSharedLockError());

router.endpoint({
    url: "/catalog/1",
    method: ["POST"],
    handler: async () => {
        // A 429 response when no reader slot is available
        throw LimitReachedReaderSemaphoreError.create("catalog");
    },
});
