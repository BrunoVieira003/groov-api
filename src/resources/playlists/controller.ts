import Elysia, { status } from "elysia";
import { addSongSchema, changePlaylistCoverSchema, createPlaylistSchema, playlistQuerySchema, reorderPlaylistSchema, updatePlaylistSchema } from "./schema";
import { PlaylistService } from "./service";
import { coverHeadersSchema, coverResponse } from "../../lib/http";

export const playlistRouter = new Elysia({prefix: 'playlists', tags: ['Playlists']})
    .post('', async ({body}) => {
        const playlist = await PlaylistService.create(body.title)
        return playlist
    }, {body: createPlaylistSchema, detail: {summary: 'Create playlist'}} )

    .get('', async ({query}) => {
        const playlists = await PlaylistService.getAll(query.title)
        return { playlists }
    }, {query: playlistQuerySchema, detail: {summary: 'Get playlists'}})

    .get(':id', async ({params}) => {
        const playlists = await PlaylistService.getById(params.id)
        return playlists
    }, {detail: {summary: 'Get playlist by id'}})

    .get('/:id/cover', async ({ params, headers }) => {
        const filepath = await PlaylistService.getCoverPathByPlaylistId(params.id)
        return coverResponse(filepath, headers['if-none-match'])
    }, {headers: coverHeadersSchema, detail: {summary: 'Get album cover by id'}})

    .patch(':id', async ({params, body}) => {
        await PlaylistService.update(params.id, body)
    }, {body: updatePlaylistSchema, detail: {summary: 'Update playlist title'}})

    .patch(':id/cover', async ({params, body}) => {
        await PlaylistService.changeCover(params.id, body.file)
    }, {body: changePlaylistCoverSchema, detail: {summary: 'Update playlist cover'}})

    .patch(':id/reorder', async ({params, body}) => {
        await PlaylistService.reorder(params.id, body.relationIds)
    }, {body: reorderPlaylistSchema, detail: {summary: 'Reorder playlist songs'}})

    .delete(':id', async ({params}) => {
        await PlaylistService.delete(params.id)
        return status(204)
    }, {detail: {summary: 'Delete playlist'}})

    .post(':id/song', async ({params, body}) => {
        for(const songId of body.songIds){
            await PlaylistService.addSong(params.id, songId)
        }
        return status(201)
    }, {body: addSongSchema, detail: {summary: 'Add song to playlist'}})

    .delete(':id/song/:relationId', async ({params}) => {
        await PlaylistService.removeSong(params.id, params.relationId)
    }, { detail: {summary: 'Remove song to playlist'}})