import { HttpRes } from "eridu-tech/http-router";

export const handler = async () => {
    const res = HttpRes.create();
    res.removeCookie("session");
    return res.setBody("Cookie removed");
};
