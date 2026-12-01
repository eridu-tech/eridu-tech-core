import { withPlugin } from "eridu-tech/middleware";
import type { PluginFn } from "eridu-tech/middleware/contracts";
import { loggingPlugin, UserService } from "./with-plugin-class.js";

const monitoringPlugin: PluginFn<UserService> = ({ enhance }) => {
    // Monitor methods...
};

const validationPlugin: PluginFn<UserService> = ({ enhance }) => {
    // Validate methods...
};

const service = new UserService();
const enhancedService = withPlugin(service, [
    loggingPlugin,
    monitoringPlugin,
    validationPlugin,
]);
