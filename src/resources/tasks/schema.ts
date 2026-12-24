import { t } from "elysia";

export const getProgressParams = t.Object({
    taskType: t.Union([
        t.Literal("scan-folder"),
        // t.Literal("upload"),
        t.Literal("prune-songs"),
        t.Literal("prune-assets"),
    ]),
    taskId: t.String()
})

export const scanFolderBody = t.Object({
    skipScanned: t.BooleanString({ default: true })
})

export const searchLyricsBody = t.Object({
    songId: t.String({format: 'uuid'})
})