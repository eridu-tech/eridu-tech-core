import { HttpRes } from "eridu-tech/http-router";

export const handler = async () => HttpRes.permanentRedirect("/new-location");
