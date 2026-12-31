import { Bunqueue } from "bunqueue/client";
import fs from 'node:fs'
import { readdir } from 'node:fs/promises'
import path from "node:path";
import { filesDir, imagesDir } from "../constants";
import { db } from "../../database";
import { albums, artists, songs } from "../../database/schema";
import { eq } from "drizzle-orm";
import { taskEvents } from "./task-events";

export const pruneQueue = new Bunqueue('prune', {
    embedded: true,
    processor: async () => {
        // prune songs
        const songFilenames = (await db.query.songs.findMany()).map(s => s.filename)

        for (let filename of songFilenames) {
            const filepath = path.join(filesDir, filename)

            if (!fs.existsSync(filepath)) {
                await db.delete(songs).where(eq(songs.filename, filename)).execute()
                console.log('Song bind to', filename, 'removed')
            }
        }

        // prune artists
        const storedArtists = await db.query.artists.findMany({
            with: {
                songs: {
                    with: {
                        song: true
                    }
                }
            }
        })
        
        for(let art of storedArtists){
            if(art.songs.length === 0){
                await db
                    .delete(artists)
                    .where(eq(artists.id, art.id))
                
                console.log('Artist ', art.name, `(${art.id.slice(0,6)})`, 'removed')
            }
        }

        // prune albums
        const storedAlbums = await db.query.albums.findMany({
            with: {
                songs: true
            }
        })

        for(let alb of storedAlbums){
            if(alb.songs.length === 0){
                await db
                    .delete(albums)
                    .where(eq(albums.id, alb.id))
                
                console.log('Album ', alb.title, `(${alb.id.slice(0,6)})`, 'removed')
            }
        }
        
        const files = (await readdir(imagesDir, { recursive: true, withFileTypes: true })).filter(f => f.isFile())

        for (let file of files) {
            const filepath = path.join(file.parentPath, file.name)

            if (filepath.includes('album')) {
                const albumId = path.basename(file.name, path.extname(file.name))
                const album = await db.query.albums.findFirst({
                    where: eq(albums.id, albumId)
                })

                if (!album) {
                    await Bun.file(filepath).delete()
                    console.log('File', file.name, 'removed')
                }
            } else if (filepath.includes('song')) {
                const songId = path.basename(file.name, path.extname(file.name))
                const song = await db.query.songs.findFirst({
                    where: eq(songs.id, songId)
                })

                if (!song) {
                    await Bun.file(filepath).delete()
                    console.log('File', file.name, 'removed')
                }
            } else if (filepath.includes('artist')) {
                const artistId = path.basename(file.name, path.extname(file.name))
                const artist = await db.query.artists.findFirst({
                    where: eq(artists.id, artistId)
                })

                if (!artist) {
                    await Bun.file(filepath).delete()
                    console.log('File', file.name, 'removed')
                }
            }
        }
    }
})

pruneQueue.on('active', (job) => {
    taskEvents.publish({
        taskId: job.id,
        queue: job.queueName,
        label: 'Pruning started',
        status: 'active',
    })
})

pruneQueue.on('failed', (job, err) => {
    taskEvents.publish({
        taskId: job.id,
        queue: job.queueName,
        label: 'Pruning failed',
        status: 'failed',
        error: err.message
    })
})

pruneQueue.on('completed', (job) => {
    taskEvents.publish({
        taskId: job.id,
        queue: job.queueName,
        label: 'Pruning complete',
        status: 'completed',
    })
})

await pruneQueue.cron('hour-prune', '*/10 * * * *', {})