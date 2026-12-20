import { auth } from "./auth";

const ADMIN_EMAIL = 'admin@email.com'
const ADMIN_PASSWORD = 'admin123'

export async function ensureAdminUser() {
    const ctx = await auth.$context

    const existing = await ctx.internalAdapter.findUserByEmail(ADMIN_EMAIL)

    if (existing) {
        return
    }

    const admin = await ctx.internalAdapter.createUser({
        email: ADMIN_EMAIL,
        name: 'Admin',
        emailVerified: true,
        role: 'admin'
    }, { method: 'email-password' })

    await ctx.internalAdapter.createAccount({
        userId: admin.id,
        providerId: 'credential',
        accountId: admin.id,
        password: await ctx.password.hash(ADMIN_PASSWORD)
    })

    console.log(`👤 Admin user created: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`)
}
