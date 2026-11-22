import { AnyColumn, SQL, sql } from "drizzle-orm"

export function containsText(column: AnyColumn, value?: string): SQL | undefined {
    const text = value?.trim()
    if (!text) return undefined

    const escaped = text.replace(/[\\%_]/g, '\\$&')
    return sql`${column} like ${`%${escaped}%`} escape '\\'`
}
