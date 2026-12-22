import { HttpRes } from "eridu-tech/http-router";

export const handler = async () => {
    const res = HttpRes.create();
    if (res.hasCookies("session")) {
        res.removeCookie("session");
    }
    return res.setBody("Checked");
};
