import { ValidationDiError } from "eridu-tech/di/contracts";

import { container } from "./container.js";

class A {
    constructor(public readonly self: A) {}
}

const aToken = container.registerFactory({
    label: "A",
    factory: () => {
        throw new Error("Should not be built");
    },
});

// A cyclic dependency graph is invalid
container.overrideFactory({
    token: aToken,
    deps: { self: aToken },
    factory: ({ self }) => new A(self),
});

// Throws ValidationDiError because the graph contains a cycle
try {
    await container.init();
} catch (error) {
    if (error instanceof ValidationDiError) {
        console.error(error);
    } else {
        throw error;
    }
}
