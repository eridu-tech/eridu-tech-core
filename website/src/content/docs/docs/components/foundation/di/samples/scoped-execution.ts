import { container } from "./container.js";

class A {
    // ...
}

// Every registration in the container has a singleton lifetime
const aToken = container.registerFactory({
    label: "A",
    deps: {},
    factory: () => new A(),
});

await container.init();

// Resolving the same token returns the same instance
const a1 = container.resolveOrFail(aToken);
const a2 = container.resolveOrFail(aToken);

console.log(a1 === a2); // true
