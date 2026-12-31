import { and, eq, like, sql } from "drizzle-orm"
import { db } from "../../database"
import { albums, artists, songs, songsToArtists } from "../../database/schema"
import { NotFoundError } from "elysia"
import path from "node:path"
import { imagesDir } from "../../lib/constants"
import { SortOptions } from "../../lib/types"
import { containsText } from "../../lib/query"

type AlbumSortOptions = SortOptions<typeof albums>

export class AlbumService {
    static async getCoverPathByAlbumId(id: string) {
        const album = await db.query.albums.findFirst({ where: eq(albums.id, id) })
        if (!album) {
            throw new NotFoundError('Album not found')
        }

        return path.join(imagesDir, 'album', `${album.id}.webp`)
    }

    static async getAll(sort: AlbumSortOptions, title?: string) {
        const albumList = await db.query.albums.findMany({
            where: containsText(albums.title, title),
            columns: {
                artistId: false
            },
            with: {
                artist: true
            },
            orderBy: (albums, order) => order[sort.order](albums[sort.field])
        })

        return albumList
    }

    static async getById(id: string) {
        const album = await db.query.albums.findFirst({
            columns: {
                artistId: false
            },
            where: eq(albums.id, id),
            with: {
                artist: true,
                songs: {
                    columns: {
                        albumId: false
                    },
                    with: {
                        album: true,
                        authors: {
                            columns: {},
                            with: {
                                artist: true
                            }
                        }
                    },
                    orderBy: ({trackNumber}, { asc }) => [asc(trackNumber)]
                }
            }
        })

        if (!album) {
            throw new NotFoundError('Album not found')
        }

        return {
            ...album,
            songs: album.songs.map(song => {
                return {
                    ...song,
                    authors: song.authors.map(aut => aut.artist)
                }
            })
        }
    }

    static async getFeaturedArtists(id: string) {
        const featArtists = await db
            .select({
                id: artists.id,
                name: artists.name
            })
            .from(artists)
            .innerJoin(songsToArtists, eq(artists.id, songsToArtists.artistId))
            .innerJoin(songs, eq(songsToArtists.songId, songs.id))
            .where(eq(songs.albumId, id))
            .groupBy(artists.id)

        return featArtists
    }

    static async search(title: string) {
        const albumList = await db.query.albums.findMany({
            where: like(albums.title, `%${title}%`),
        })

        const result = albumList.map((album) => {
            return {
                id: album.id,
                title: album.title,
            }
        })

        return result
    }
}