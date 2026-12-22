import { container } from "./container.js";
import { Log } from "./log.js";

const logToken = container.registerValue({
    label: "Log",
    value: new Log(),
});

await container.init();

if (container.has(logToken)) {
    console.log("Log is resolvable");
}
