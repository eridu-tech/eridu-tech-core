import { contextToken } from "eridu-tech/execution-context/contracts";

// A context token for the current request id
export const REQUEST_ID = contextToken<string>("RequestId");
