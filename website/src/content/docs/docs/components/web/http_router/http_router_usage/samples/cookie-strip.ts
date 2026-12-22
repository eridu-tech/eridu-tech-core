import { HttpRes } from "eridu-tech/http-router";

export const handler = async () => {
    return HttpRes.create().withoutCookies().setBody("All cookies stripped");
};
