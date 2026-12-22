import { FailedAcquireLockError } from "eridu-tech/lock/contracts";
import { withHttpLockError } from "eridu-tech/lock/middlewares";
import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});

router.use(withHttpLockError());

router.endpoint({
    url: "/jobs/1",
    method: ["POST"],
    handler: async () => {
        // A 409 response when another caller owns the lock
        throw FailedAcquireLockError.create("job:1");
    },
});
