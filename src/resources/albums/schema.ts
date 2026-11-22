import { t } from "elysia";

export const albumQuerySchema = t.Object({
    title: t.Optional(t.String({ description: 'Filter albums whose title contains this text' })),
    sortField: t.UnionEnum(['title', 'year'], { default: 'title' }),
    sortOrder: t.UnionEnum(['asc', 'desc'], { default: 'asc' })
})