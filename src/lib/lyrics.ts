import fs from 'node:fs'
import path from 'node:path'
import { filesDir } from './constants'

export const lyricLineRegex = /\[\d\d:\d\d\.\d\d\][\s\S]*/g
export const lyricHeaderRegex = /\[[A-Za-z][A-Za-z]:[A-Za-z]+\]/g
export const lyricTimestampRegex = /\[\d+:\d*.\d*\][\s\S]*/i

export function findLyricsFile(songFilename: string) {
    const basePath = songFilename.slice(0, songFilename.length - path.extname(songFilename).length)

    return ['txt', 'lrc']
        .map(ext => path.join(filesDir, `${basePath}.${ext}`))
        .find(filepath => fs.existsSync(filepath))
}

export function extractTimestampToSeconds(text: string) {
    const rawTimestamp = lyricTimestampRegex.exec(text)?.[0]
    if (!rawTimestamp) {
        return undefined
    }

    const timestamp = rawTimestamp.replace('[', '').replace(']', '')
    const minutes = parseFloat(timestamp.split(':')[0]) * 60
    const seconds = parseFloat(timestamp.split(':')[1])

    return minutes + seconds
}