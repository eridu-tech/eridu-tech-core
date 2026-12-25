import { ForbiddenDepDiError } from "eridu-tech/di/contracts";

import { container } from "./container.js";
import { Log } from "./log.js";

const logToken = container.registerValue({
    label: "Log",
    value: new Log(),
});

// Mark the token as forbidden, for example in test code
container.forbid(logToken);

// Throws ForbiddenDepDiError because the token is forbidden
try {
    container.resolveOrFail(logToken);
} catch (error) {
    if (error instanceof ForbiddenDepDiError) {
        console.error(error);
    } else {
        throw error;
    }
}
