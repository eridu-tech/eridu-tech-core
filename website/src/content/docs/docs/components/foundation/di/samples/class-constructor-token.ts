import { diToken } from "eridu-tech/di/contracts";

import type { Database } from "./database.js";

// Typed token for the Database service.
const DATABASE = diToken<Database>("Database");
