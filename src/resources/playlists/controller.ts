import Elysia, { status } from "elysia";
import { addSongSchema, changePlaylistCoverSchema, createPlaylistSchema, playlistQuerySchema, reorderPlaylistSchema, updatePlaylistSchema, updatePlaylistVisibilitySchema } from "./schema";
import { PlaylistService } from "./service";
import { coverHeadersSchema, coverResponse } from "../../lib/http";
import { requireAuth } from "../../lib/session";

export const playlistRouter = new Elysia({prefix: 'playlists', tags: ['Playlists']})
    .use(requireAuth)

    .post('', async ({body, user}) => {
        const playlist = await PlaylistService.create(body.title, user.id)
        return playlist
    }, {body: createPlaylistSchema, auth: true, detail: {summary: 'Create playlist'}} )

    .get('', async ({query, user}) => {
        const playlists = await PlaylistService.getAll(user ? user.id : "", query.title, query.userOnly)
        return { playlists }
    }, {query: playlistQuerySchema, optionalAuth: true, detail: {summary: 'Get playlists'}})

    .get(':id', async ({params, user}) => {
        const playlists = await PlaylistService.getById(params.id, user ? user.id : "")
        return playlists
    }, {optionalAuth: true, detail: {summary: 'Get playlist by id'}})

    .get('/:id/cover', async ({ params, headers }) => {
        const filepath = await PlaylistService.getCoverPathByPlaylistId(params.id)
        return coverResponse(filepath, headers['if-none-match'])
    }, {headers: coverHeadersSchema, detail: {summary: 'Get album cover by id'}})

    .patch(':id', async ({params, body, user}) => {
        await PlaylistService.update(params.id, user.id, body)
    }, {body: updatePlaylistSchema, auth: true, detail: {summary: 'Update playlist title'}})

    .patch(':id/visibility', async ({params, body, user}) => {
        await PlaylistService.update(params.id, user.id, body)
    }, {body: updatePlaylistVisibilitySchema, auth: true, detail: {summary: 'Update playlist visibility'}})

    .patch(':id/cover', async ({params, body, user}) => {
        await PlaylistService.changeCover(params.id, user.id, body.file)
    }, {body: changePlaylistCoverSchema, auth: true, detail: {summary: 'Update playlist cover'}})

    .patch(':id/reorder', async ({params, body, user}) => {
        await PlaylistService.reorder(params.id, user.id, body.relationIds)
    }, {body: reorderPlaylistSchema, auth: true, detail: {summary: 'Reorder playlist songs'}})

    .delete(':id', async ({params, user}) => {
        await PlaylistService.delete(params.id, user.id)
        return status(204)
    }, {auth: true, detail: {summary: 'Delete playlist'}})

    .post(':id/song', async ({params, body, user}) => {
        for(const songId of body.songIds){
            await PlaylistService.addSong(params.id, user.id, songId)
        }
        return status(201)
    }, {body: addSongSchema, auth: true, detail: {summary: 'Add song to playlist'}})

    .delete(':id/song/:relationId', async ({params, user}) => {
        await PlaylistService.removeSong(params.id, user.id, params.relationId)
    }, { auth: true, detail: {summary: 'Remove song to playlist'}})
