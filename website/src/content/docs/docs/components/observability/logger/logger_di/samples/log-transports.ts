import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { NoOpLogAdapter } from "eridu-tech/log/no-op-log-adapter";

export const consoleLogAdapter = new ConsoleLogAdapter();
export const noOpLogAdapter = new NoOpLogAdapter();
