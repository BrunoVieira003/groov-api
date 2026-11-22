import { t } from "elysia"

const uploadMimeTypes = [
    'audio/mpeg',
    'audio/flac', 'audio/x-flac',
    'audio/ogg', 'audio/opus', 'audio/x-opus+ogg',
    'audio/mp4', 'audio/x-m4a', 'audio/m4a',
    'audio/aac', 'audio/x-aac',
    'audio/wav', 'audio/x-wav', 'audio/vnd.wave',
    'audio/aiff', 'audio/x-aiff',
]

export const uploadBodySchema = t.Object({
    file: t.File({
        type: uploadMimeTypes,
        error: 'File format not supported'
    })
})

export const songQuerySchema = t.Object({
    title: t.Optional(t.String({ description: 'Filter songs whose title contains this text' })),
    sortField: t.UnionEnum(['title', 'createdAt', 'updatedAt'], { default: 'createdAt' }),
    sortOrder: t.UnionEnum(['asc', 'desc'], { default: 'asc' })
})

export const RangeHeaderSchema = t.Object({
    range: t.Optional(
        t.String({ pattern: '^bytes=\\d*-\\d*$' })
    )
})