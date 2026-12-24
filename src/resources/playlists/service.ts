import { and, eq, like, or } from "drizzle-orm";
import { db } from "../../database";
import { playlists, songs, songsToPlaylists, user } from "../../database/schema";
import { NotFoundError } from "elysia";
import { existsSync } from 'fs'
import path from "path";
import { imagesDir } from "../../lib/constants";
import { containsText } from "../../lib/query";

interface UpdatePlaylist {
    title?: string
    public?: boolean
}


export class PlaylistService {
    static async create(title: string, userId: string) {
        const [playlist] = await db.insert(playlists).values({
            title,
            userId
        }).returning()

        return playlist
    }

    static async getAll(userId: string, title?: string, userOnly?: boolean) {
        const playlistList = await db.query.playlists.findMany({
            where: and(
                or(
                    eq(playlists.userId, userId),
                    !userOnly ? eq(playlists.public, true) : undefined
                ),
                containsText(playlists.title, title)
            ),
            with: {
                user: {
                    columns: {
                        id: true,
                        name: true
                    },
                }
            }
        })
        const playlistResult = playlistList.map((p) => ({
            id: p.id,
            title: p.title,
            owner: {
                id: p.user?.id,
                name: p.user?.name
            }
        }))
        return playlistResult
    }

    static async getById(id: string, userId: string, userOnly?: boolean) {
        const playlist = await db.query.playlists.findFirst({
            where: 
                and(
                    eq(playlists.id, id), 
                    or(
                        eq(playlists.userId, userId), 
                        !userOnly ? eq(playlists.public, true) : undefined
                    )
                ),
            with: {
                user: {
                    columns: {
                        id: true,
                        name: true
                    }
                },
                songs: {
                    orderBy: ({trackNumber}, { asc }) => [asc(trackNumber)],
                    with: {
                        song: {
                            columns: {
                                createdAt: false,
                                updatedAt: false,
                                albumId: false
                            },
                            with: {
                                authors: {
                                    columns: {},
                                    with: { artist: true }
                                },
                                album: true
                            }
                        }
                    },
                    columns: {
                        id: true,
                        trackNumber: true,
                    }
                }
            }
        })

        if (!playlist) {
            throw new NotFoundError('Playlist not found')
        }

        const result = {
            id: playlist.id,
            title: playlist.title,
            public: playlist.public,
            owner: {
                id: playlist.user?.id,
                name: playlist.user?.name,
            },
            songs: playlist.songs.map(son => ({ ...son.song, trackNumber: son.trackNumber, relationId: son.id, authors: son.song.authors.map(aut => aut.artist) }))
        }

        return result
    }

    static async getCoverPathByPlaylistId(id: string) {
        const playlist = await db.query.playlists.findFirst({ where: eq(playlists.id, id) })
        if (!playlist) {
            throw new NotFoundError('Playlist not found')
        }

        return path.join(imagesDir, 'playlist', `${playlist.id}.webp`)
    }

    static async update(playlistId: string, userId: string, data: UpdatePlaylist) {
        const playlist = await this.getById(playlistId, userId, true)

        await db.update(playlists)
        .set({
            title: data.title ?? playlist.title,
            public: data.public ?? playlist.public
        })
        .where(eq(playlists.id, playlistId))
    }

    static async delete(playlistId: string, userId: string) {
        await this.getById(playlistId, userId, true)

        await db.delete(playlists).where(eq(playlists.id, playlistId))

        const playlistCoverFile = Bun.file(path.join(imagesDir, 'playlist',`${playlistId}.webp`))
        await playlistCoverFile.delete()
    }

    static async addSong(playlistId: string, userId: string, songId: string) {
        const playlist = await this.getById(playlistId, userId, true)

        const song = await db.query.songs.findFirst({ where: eq(songs.id, songId) })
        if (!song) {
            throw new NotFoundError('Song not found')
        }

        let nextTrackNumber = Math.max(...playlist.songs.map(s => s.trackNumber || -1), 0) + 1
        await db.insert(songsToPlaylists).values({
            playlistId,
            songId,
            trackNumber: nextTrackNumber
        })

        const songCoverFilepath = path.join(imagesDir, 'song', `${songId}.webp`)
        if (existsSync(songCoverFilepath)) {
            const playlistsCoverFilepath = path.join(imagesDir, 'playlist', `${playlistId}.webp`)
            if (!existsSync(playlistsCoverFilepath)) {
                const file = Bun.file(songCoverFilepath);
                await Bun.write(playlistsCoverFilepath, file);
            }
        }
    }

    static async removeSong(playlistId: string, userId: string, relationId: string) {
        await this.getById(playlistId, userId, true)

        await db.delete(songsToPlaylists).where(and(
            eq(songsToPlaylists.playlistId, playlistId),
            eq(songsToPlaylists.id, relationId)
            )
        )
        const playlist = await this.getById(playlistId, userId)

        let nextTrackNumber = 1
        for(let song of playlist.songs){
            await db.update(songsToPlaylists)
                .set({trackNumber: nextTrackNumber})
                .where(eq(songsToPlaylists.id, song.relationId))
                .execute()


            nextTrackNumber += 1
        }

    }

    static async search(title: string, userId?: string) {
        if (!userId) {
            return []
        }

        const playlistList = await db.query.playlists.findMany({
            where: and(
                or(
                    eq(playlists.userId, userId),
                    eq(playlists.public, true)
                ),
                like(playlists.title, `%${title}%`)
            ),
            with: {
                user: {
                    columns: {
                        id: true,
                        name: true
                    }
                }
            }
        })

        const result = playlistList.map((playlist) => {
            return {
                id: playlist.id,
                title: playlist.title,
                owner: {
                    id: playlist.user?.id,
                    name: playlist.user?.name
                }
            }
        })

        return result
    }

    static async changeCover(playlistId: string, userId: string, file: File) {
        await this.getById(playlistId, userId, true)

        const playlistsCoverFilepath = path.join(imagesDir, 'playlist', `${playlistId}.webp`)
        await new Bun.Image(file)
            .webp({ lossless: true })
            .write(playlistsCoverFilepath)
    }

    static async reorder(playlistId: string, userId: string, relationIds: string[]){
        await this.getById(playlistId, userId, true)

        let trackNumber = 1
        for(let id of relationIds){
            await db
            .update(songsToPlaylists)
            .set({
                trackNumber
            })
            .where(eq(songsToPlaylists.id, id))

            trackNumber++
        }
    }
}