import Elysia from "elysia";
import TaskService from "./service";
import { scanFolderBody } from "./schema";
import { requireAuth } from "../../lib/session";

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
