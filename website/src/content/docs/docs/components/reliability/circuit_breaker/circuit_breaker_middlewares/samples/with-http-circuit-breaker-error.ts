import { OpenCircuitBreakerError } from "eridu-tech/circuit-breaker/contracts";
import { withHttpCircuitBreakerError } from "eridu-tech/circuit-breaker/middlewares";
import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});

router.use(withHttpCircuitBreakerError());

router.endpoint({
    url: "/payments/1",
    method: ["POST"],
    handler: async () => {
        // A 503 response when the circuit is open
        throw OpenCircuitBreakerError.create("payments");
    },
});
