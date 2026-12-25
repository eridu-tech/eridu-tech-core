import { diToken } from "eridu-tech/di/contracts";

import type { IDatabase } from "./idatabase.js";

// token created with diToken where
// `"Database service"` is the description and `IDatabase` is the phantom type.
export const IDATABASE = diToken<IDatabase>("Database service");
