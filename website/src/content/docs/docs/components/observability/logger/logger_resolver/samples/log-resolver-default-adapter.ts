import { logResolver } from "./log-resolver-initial-config.js";

// Uses the adapter configured as the default (console)
logResolver.use().info(["Uses the default adapter"]);
