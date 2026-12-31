import { Bunqueue } from "bunqueue/client";
import SongService from "../../resources/song/service";
import { fetch } from "bun";
import path from "path";
import { filesDir } from "../constants";
import { taskEvents } from "./task-events";

export interface SearchLyricsJobData {
    songId: string
    title?: string
    searchId?: string
}

export const searchLyricsQueue = new Bunqueue<SearchLyricsJobData>('search-lyrics', {
    embedded: true,
    processor: async (job) => {
        const { songId } = job.data
        const song = await SongService.getSongById(songId)

        const url = new URL("https://api.lrcmux.dev/get")

        url.searchParams.set("title", song.title)
        if(song.authors.length > 0){
            url.searchParams.set("artist", song.authors[0].name)
        }

        if(song.album){
            url.searchParams.set("album", song.album.title)
        }

        url.searchParams.set("format", "lrc")
        url.searchParams.set("level", "line")


        const response = await fetch(url, {
            headers: {
                "User-Agent": "Groov v1.0.0 (https://github.com/BrunoVieira003/groov-api)"
            }
        })
        if(response.status === 404 || !response.ok){
            console.log(response.status, await response.text())
            throw new Error(`Can't find lyrics to ${song.title} - ${song.authors.map(a => a.name).join(",")}`)
        }
        const rawContent = await response.text()
        const content = rawContent.split('\n')
        
        const filepath = path.join(filesDir, song.filename)
        const lyricsFilepath = filepath.slice(0, filepath.length - path.extname(filepath).length) + ".lrc"

        const lyricsFile = Bun.file(lyricsFilepath)
        const writer = lyricsFile.writer()
        for(let c of content){
            await writer.write(`${c}\n`)
        }

        await writer.flush()
    }
})

searchLyricsQueue.on('failed', (job, err) => {
    const {searchId, songId, title} = job.data
    if(searchId){
        taskEvents.publish({
            taskId: searchId,
            queue: 'missing-lyrics',
            label: `Failed to find lyrics for ${title ?? songId}`,
            status: 'active',
            error: err.message
        }, {buffer: false})
        return
    }

    taskEvents.publish({
        taskId: job.id,
        queue: job.queueName,
        label: 'Failed to find lyrics for song',
        status: 'failed',
        error: err.message
    })
})

searchLyricsQueue.on('completed', (job) => {
    const {searchId, songId, title} = job.data
    if(searchId){
        taskEvents.publish({
            taskId: searchId,
            queue: 'missing-lyrics',
            label: `Lyrics added for ${title ?? songId}`,
            status: 'active',
        }, {buffer: false})
        return
    }

    taskEvents.publish({
        taskId: job.id,
        queue: job.queueName,
        label: `Lyrics added for song ${job.data.songId}`,
        status: 'completed'
    })
})