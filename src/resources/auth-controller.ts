import { Elysia, Context } from "elysia";
import { auth } from "../lib/auth";
import { MethodNotAllowed } from "../lib/errors";

const BETTER_AUTH_ACCEPT_METHODS = ["POST", "GET"]

const betterAuthView = (context: Context) => {
    if (BETTER_AUTH_ACCEPT_METHODS.includes(context.request.method)) {
        return auth.handler(context.request);
    } else {
        throw new MethodNotAllowed()
    }
}

export const authRouter = new Elysia({
    tags: ['Auth']
}).all("/api/auth/*", betterAuthView, { parse: 'none' })
