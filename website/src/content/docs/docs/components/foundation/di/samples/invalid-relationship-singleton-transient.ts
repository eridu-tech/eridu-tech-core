import { ValidationDiError } from "eridu-tech/di/contracts";
import { container } from "./container.js";
import { A, B, C } from "./dependency-chain.js";

const aToken = container.registerFactory({
    label: "A",
    factory: () => new A(),
    deps: {},
});

const bToken = container.registerFactory({
    label: "B",
    factory: ({ a }) => new B(a),
    deps: { a: aToken },
});

const cToken = container.registerFactory({
    label: "C",
    factory: ({ b }) => new C(b),
    deps: { b: bToken },
});

// Introduce a cycle: A now depends on C, which already depends on A
container.overrideFactory({
    token: aToken,
    deps: { c: cToken },
    factory: (deps) => new A(),
});

// will throw ValidationDiError because the graph contains a cycle
try {
    await container.init();
} catch (error) {
    if (error instanceof ValidationDiError) {
        console.error(error);
    } else {
        throw error;
    }
}
