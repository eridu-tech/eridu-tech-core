import { HttpReq } from "eridu-tech/http-router";

const httpReq = HttpReq.test("/api/data")
    .setMethod("POST")
    .addParam("id", "42")
    .addSearchParam("include", "profile")
    .addHeader("authorization", "Bearer token")
    .addCookie("session", "abc123")
    .setJson({ name: "John" })
    .build();
