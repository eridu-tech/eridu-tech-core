import { UnableToDispatchEventBusError } from "eridu-tech/event-bus/contracts";
import { withHttpEventBusError } from "eridu-tech/event-bus/middlewares";
import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext({ adapter: new AlsExecutionContextAdapter() }),
});

router.use(withHttpEventBusError());

router.endpoint({
    url: "/users/1",
    method: ["POST"],
    handler: async () => {
        // A 503 response when the event bus adapter fails
        throw UnableToDispatchEventBusError.create("user.created");
    },
});
