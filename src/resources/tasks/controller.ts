import Elysia, { sse } from "elysia";
import TaskService from "./service";
import { scanFolderBody, searchLyricsBody } from "./schema";
import { requireAuth } from "../../lib/session";
import { TaskEvent, taskEvents } from "../../lib/queues/task-events";

export const taskRouter = new Elysia({ prefix: '/tasks', tags: ['Tasks'] })
    .use(requireAuth)
    .post('scan-folder', async ({ body }) => {
        const result = await TaskService.createScanFolderTask(body.skipScanned)
        return result
    }, { body: scanFolderBody, admin: true, detail: {summary: 'Scans folder'} })
    .post('prune', async () => {
        const result = await TaskService.createPruneTask()
        return result
    }, { admin: true, detail: {summary: 'Prune songs'} })
    .post('lyrics/search', async ({body}) => {
        const result = await TaskService.createSearchLyricsTask(body.songId)
        return result
    }, { body: searchLyricsBody, detail: {summary: 'Search for lyrics of song'} })
    .post('lyrics/search-missing', async () => {
        const result = await TaskService.createMissingLyricsTask()
        return result
    }, { admin: true, detail: {summary: 'Search lyrics for all songs without them'} })

    .get('events', async function* ({request, set}){
        set.headers['cache-control'] = 'no-cache'
        set.headers['x-accel-buffering'] = 'no'

        const lastId = Number(request.headers.get('last-event-id') ?? 0)
        for(const missed of taskEvents.since(lastId)){
            yield sse({id: String(missed.id), event: 'task', data: missed})
        }

        const pending: TaskEvent[] = []
        let wake: (() => void)| null = null
        const onTask = (e: TaskEvent) => {
            pending.push(e) 
            if(wake){
                wake()
            }
        }
        taskEvents.on('task', onTask)

        try {
            while (!request.signal.aborted) {
                if (pending.length === 0)
                    await new Promise<void>(r => {
                    const t = setTimeout(() => { wake = null; r() }, 25_000)
                    wake = () => { clearTimeout(t); wake = null; r() }
                    })

                if (pending.length === 0) { yield sse({ event: 'ping', data: Date.now() }); continue }
                while (pending.length) {
                    const e = pending.shift()!
                    yield sse({ id: String(e.id), event: 'task', data: e })
                }
            }
        } finally {
            taskEvents.off('task', onTask)
        }
    }, {auth: true})
