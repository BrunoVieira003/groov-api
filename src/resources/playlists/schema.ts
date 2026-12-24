import { t } from "elysia";

export const playlistQuerySchema = t.Object({
    title: t.Optional(t.String({ description: 'Filter playlists whose title contains this text' })),
    userOnly: t.Optional(t.Boolean({ description: 'Filter only playlists the user own' }))
})

export const createPlaylistSchema = t.Object({
    title: t.String()
})

export const updatePlaylistSchema = t.Object({
    title: t.Optional(t.String()),
})

export const updatePlaylistVisibilitySchema = t.Object({
    public: t.Optional(t.Boolean()),
})

export const changePlaylistCoverSchema = t.Object({
    file: t.File({type: ['image/jpeg', 'image/png', 'image/webp']}),
})

export const reorderPlaylistSchema = t.Object({
    relationIds: t.Array(t.String())
})

export const addSongSchema = t.Object({
    songIds: t.Array(t.String({format: 'uuid'}))
})
