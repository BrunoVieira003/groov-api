import path from 'node:path'
import process from 'node:process'

export const filesDir = path.join(process.cwd(), 'music')
export const imagesDir = path.join(process.cwd(), 'assets', 'images')

export const supportedFileFormats = [
    'mp3',
    'flac',
    'ogg',
    'opus',
    'm4a',
    'aac',
    'wav',
    'aiff',
    'aif',
    'MP3',
    'FLAC',
    'OGG',
    'OPUS',
    'M4A',
    'AAC',
    'WAV',
    'AIFF',
    'AIF',

]