import { t } from "elysia";

export const artistQuerySchema = t.Object({
    name: t.Optional(t.String({ description: 'Filter artists whose name contains this text' })),
    sortField: t.UnionEnum(['name'], {default: 'name'}),
    sortOrder: t.UnionEnum(['asc', 'desc'], {default: 'asc'})
})