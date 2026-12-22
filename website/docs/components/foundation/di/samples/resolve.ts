import { container } from "./container.js";
import { Log } from "./log.js";

const logToken = container.registerValue({
    label: "Log",
    value: new Log(),
});

await container.init();

const log = container.resolve(logToken);
if (log) {
    log.log("Log is available");
}
