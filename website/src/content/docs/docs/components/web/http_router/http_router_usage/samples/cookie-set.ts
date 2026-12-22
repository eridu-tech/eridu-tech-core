import { TimeSpan } from "eridu-tech/time-span";
import { HttpRes } from "eridu-tech/http-router";

export const handler = async () => {
    const res = HttpRes.create();
    res.putCookie("session", "abc123", {
        httpOnly: true,
        secure: true,
        maxAge: TimeSpan.fromHours(1),
        path: "/",
        sameSite: "Lax",
    });
    return res.setBody("Cookie set");
};
