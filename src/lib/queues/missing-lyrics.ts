import { Bunqueue, FlowProducer } from "bunqueue/client";
import { taskEvents } from "./task-events";

export interface MissingLyricsJobData {
    searchId: string
    total: number
}

export const missingLyricsQueue = new Bunqueue<MissingLyricsJobData>('missing-lyrics', {
    embedded: true,
    processor: () => {}
})

missingLyricsQueue.on('completed', (job) => {
    taskEvents.publish({
        taskId: job.data.searchId,
        queue: job.queueName,
        label: `Lyrics search completed. ${job.data.total} songs checked`,
        status: 'completed',
    })
})

export const missingLyricsFlow = new FlowProducer({embedded: true})
