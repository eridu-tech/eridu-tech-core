import { ServiceNotFoundDiError, diToken } from "eridu-tech/di/contracts";

import { container } from "./container.js";
import { Log } from "./log.js";

await container.init();

const logToken = diToken<Log>("Log");

// Throws ServiceNotFoundDiError because Log is not registered
try {
    container.resolveOrFail(logToken);
} catch (error) {
    if (error instanceof ServiceNotFoundDiError) {
        console.error(error);
    } else {
        throw error;
    }
}
