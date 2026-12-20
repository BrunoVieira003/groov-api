import { Elysia } from "elysia";
import { auth } from "./auth";

export const requireAuth = new Elysia({ name: 'require-auth' })
    .macro({
        auth: {
            async resolve({ status, request: { headers } }) {
                const result = await auth.api.getSession({ headers })

                if (!result) {
                    return status(401, { error: 'Unauthorized' })
                }

                return { user: result.user, session: result.session }
            }
        }
    })
