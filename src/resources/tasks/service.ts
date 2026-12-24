import fs from 'node:fs';
import { filesDir, imagesDir, supportedFileFormats } from '../../lib/constants';
import { db } from '../../database';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { readFileQueue } from '../../lib/queues/read-file';
import { pruneQueue } from '../../lib/queues/prune';
import { searchLyricsQueue } from '../../lib/queues/search-lyrics';

function getAllFiles(dir: string, files: string[] = [], baseDir?: string): string[] {
    const absoluteDir = path.resolve(dir);
    const absoluteBaseDir = baseDir ? path.resolve(baseDir) : absoluteDir;

    const foundFiles = fs.readdirSync(absoluteDir);

    for (let found of foundFiles) {
        const foundpath = path.join(absoluteDir, found);
        const isDirectory = fs.statSync(foundpath).isDirectory();

        if (isDirectory) {
            getAllFiles(foundpath, files, absoluteBaseDir);
        } else {
            const relativePath = path.relative(absoluteBaseDir, foundpath);
            files.push(relativePath);
        }
    }

    return files;
}

export default class TaskService {
    static async createScanFolderTask(skipScanned: boolean) {
        const filenames = getAllFiles(filesDir)

        const songFiles = filenames.filter(fil => {
            for (let fileformat of supportedFileFormats) {
                if (fil.endsWith(fileformat)) {
                    return true
                }
            }

            return false
        })

        const jobs = await readFileQueue.addBulk(songFiles.map(filename => {
            return {
                name: filename,
                data: { filename, skipScanned },
            }
        }))

        return { detectedFiles: filenames.length, tasks: jobs.map(j => j.id) }
    }

    static async createPruneTask(){
        const job = await pruneQueue.add('prune', {})
        return { taskId: job.id }
    }

    static async createSearchLyricsTask(songId: string){
        const job = await searchLyricsQueue.add('prune', {songId})
        return { taskId: job.id }
    }
}