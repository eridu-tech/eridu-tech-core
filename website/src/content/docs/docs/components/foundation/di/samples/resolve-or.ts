import { diToken } from "eridu-tech/di/contracts";

import { container } from "./container.js";
import { ConsoleLog, Log } from "./log.js";

await container.init();

const logToken = diToken<Log>("Log");
const log = container.resolveOr(logToken, new ConsoleLog());
log.log("Always has a log");
