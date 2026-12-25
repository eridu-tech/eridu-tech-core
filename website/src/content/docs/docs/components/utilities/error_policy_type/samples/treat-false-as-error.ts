import { use } from "eridu-tech/middleware";
import { retry } from "eridu-tech/resilience";

const func = use(async (): Promise<boolean> => {
    // Will be
    console.log("EXECUTING");
    return false;
}, [
    retry({
        maxAttempts: 4,
        errorPolicy: {
            treatFalseAsError: true,
        },
    }),
]);

await func();
