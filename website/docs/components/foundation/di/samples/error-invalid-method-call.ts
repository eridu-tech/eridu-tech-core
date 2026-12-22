import { LateRegistrationDiError } from "eridu-tech/di/contracts";
import { container } from "./container.js";

await container.init();

// Throws LateRegistrationDiError because fork() cannot be called after init()
try {
    container.fork();
} catch (error) {
    if (error instanceof LateRegistrationDiError) {
        console.error(error);
    } else {
        throw error;
    }
}
