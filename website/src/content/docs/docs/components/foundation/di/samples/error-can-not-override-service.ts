import { LateRegistrationDiError } from "eridu-tech/di/contracts";

import { container } from "./container.js";

await container.init();

// Throws LateRegistrationDiError because lifecycle hooks cannot be registered
// after the container is initialized
try {
    container.onAfterInit(() => {
        console.log("Too late");
    });
} catch (error) {
    if (error instanceof LateRegistrationDiError) {
        console.error(error);
    } else {
        throw error;
    }
}
