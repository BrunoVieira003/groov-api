import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../database";
import { account, session, user, verification } from "../database/auth-schema";
import { admin } from "better-auth/plugins";

const configuredOrigins = (Bun.env.TRUSTED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

export const trustedOrigins = configuredOrigins.length > 0 ? configuredOrigins : ['*']

export const allowAnyOrigin = trustedOrigins.includes('*')

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: 'sqlite',
        schema: { user, session, account, verification }
    }),

    secret: Bun.env.BETTER_AUTH_SECRET,
    baseURL: Bun.env.BETTER_AUTH_URL,

    trustedOrigins,

    emailAndPassword: {
        enabled: true,
        autoSignIn: true
    },

    session: {
        cookieCache: { enabled: true, maxAge: 5 * 60 }
    },

    advanced: {
        useSecureCookies: Bun.env.AUTH_SECURE_COOKIES === 'true'
    },

    plugins: [
        admin({
            adminUserIds: ["1"]
        })
    ]
});
