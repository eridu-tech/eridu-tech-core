import { diToken, optionalDiToken } from "eridu-tech/di/contracts";

import { container } from "./container.js";

import type { Log } from "./log.js";

const loggerToken = diToken<Log>("Logger");
const optionalLoggerToken = optionalDiToken(loggerToken);

export const appToken = container.registerFactory({
    label: "App",
    deps: { logger: optionalLoggerToken },
    factory: ({ logger }) => {
        return { logger };
    },
});

await container.init();

const app = container.resolveOrFail(appToken);
console.log(app.logger); // null because no service is registered for loggerToken
