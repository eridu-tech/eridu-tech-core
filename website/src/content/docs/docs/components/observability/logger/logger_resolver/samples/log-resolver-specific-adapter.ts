import { logResolver } from "./log-resolver-initial-config.js";

// Uses the adapter registered under the "no-op" alias
logResolver.use("no-op").info(["Uses the no-op adapter"]);
