import { contextToken } from "eridu-tech/execution-context/contracts";
import { ValidationError } from "eridu-tech/utilities";
import { z } from "zod";

import { executionContext } from "./execution-context-initial-config.js";

const userIdToken = contextToken<string>("userId", {
    schema: z.string().min(3),
});

executionContext.run(() => {
    executionContext.put(userIdToken, "user-123");

    try {
        executionContext.put(userIdToken, "no");
    } catch (error) {
        if (error instanceof ValidationError) {
            console.error(error.issues);
        } else {
            throw error;
        }
    }
});
