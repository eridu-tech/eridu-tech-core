import { withPlugin } from "eridu-tech/middleware";
import {
    type IPluginObject,
    type MiddlewareFn,
    type PluginArgs,
} from "eridu-tech/middleware/contracts";

import { UserService } from "./with-plugin-class.js";

class MetricsClient {
    record(method: string, durationMs: number): void {
        console.log(`${method} took ${durationMs}ms`);
    }
}

const client = new MetricsClient();

class MetricsPlugin implements IPluginObject<UserService> {
    constructor(private readonly metricsClient: MetricsClient) {}

    invoke({ enhance, instance }: PluginArgs<UserService>[0]): void {
        const metricsMiddleware: MiddlewareFn<[string], Promise<{ name: string }>> = async ({
            args,
            next,
        }) => {
            const start = performance.now();
            const result = await next(args);
            const duration = performance.now() - start;
            this.metricsClient.record("getUser", duration);
            return result;
        };

        enhance(instance, "getUser", metricsMiddleware);
    }
}

const service = new UserService();
const enhancedService = withPlugin(service, new MetricsPlugin(client));
