import { contextToken } from "eridu-tech/execution-context/contracts";

// A context token whose value is provided at runtime in the execution context
export const REQUEST_ID = contextToken<string>("RequestId");
