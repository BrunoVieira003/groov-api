import { Bunqueue, FlowProducer } from "bunqueue/client";
import { taskEvents } from "./task-events";

export interface ScanFolderJobData { 
    skipScanned: boolean 
    scanId: string
    total: number 
}

export const scanFolderQueue = new Bunqueue<ScanFolderJobData>('scan-folder', {
    embedded: true,
    processor: () => {}
})

scanFolderQueue.on('completed', (job) => {
    taskEvents.publish({
        taskId: job.data.scanId,
        queue: job.queueName,
        label: `Scan completed. ${job.data.total} files scanned`,
        status: 'completed',
    })
})

export const scanFlow = new FlowProducer({embedded: true})