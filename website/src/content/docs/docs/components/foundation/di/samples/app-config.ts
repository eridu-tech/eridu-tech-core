import { diToken } from "eridu-tech/di/contracts";

export interface AppConfig {
    apiUrl: string;
    timeout: number;
}

export const CONFIG = diToken<AppConfig>("AppConfig");
