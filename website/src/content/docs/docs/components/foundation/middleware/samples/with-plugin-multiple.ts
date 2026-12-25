import { withPlugin } from "eridu-tech/middleware";

import { loggingPlugin, UserService } from "./with-plugin-class.js";

import type { PluginFn } from "eridu-tech/middleware/contracts";

const monitoringPlugin: PluginFn<UserService> = ({ enhance, instance }) => {
    // Monitor methods...
};

const validationPlugin: PluginFn<UserService> = ({ enhance, instance }) => {
    // Validate methods...
};

const service = new UserService();
const enhancedService = withPlugin(service, [loggingPlugin, monitoringPlugin, validationPlugin]);
