import Elysia from "elysia";
import TaskService from "./service";
import { scanFolderBody } from "./schema";

export const taskRouter = new Elysia({ prefix: '/tasks', tags: ['Tasks'] })
    .post('scan-folder', async ({ body }) => {
        const result = await TaskService.createScanFolderTask(body.skipScanned)
        return result
    }, { body: scanFolderBody, detail: {summary: 'Scans folder'} })
    .post('prune', async () => {
        const result = await TaskService.createPruneTask()
        return result
    }, { detail: {summary: 'Prune songs'} })
