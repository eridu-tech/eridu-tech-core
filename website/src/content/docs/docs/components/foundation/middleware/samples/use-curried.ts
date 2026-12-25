import { use } from "eridu-tech/middleware";

import type { MiddlewareFn } from "eridu-tech/middleware/contracts";

const withTiming: MiddlewareFn<[name: string], string> = ({ args, next }) => {
    const start = performance.now();
    const result = next(args);
    console.log(`${args[0]} took ${performance.now() - start}ms`);
    return result;
};

// Build the middleware chain once
const wrap = use<[name: string], string>(withTiming);

// Apply it to any invocable with the same signature
const greet = wrap((name: string) => `Hello, ${name}!`);
const farewell = wrap((name: string) => `Goodbye, ${name}!`);

greet("Alice");
// Logs: "Alice took 0.1ms"

farewell("Bob");
// Logs: "Bob took 0.1ms"
