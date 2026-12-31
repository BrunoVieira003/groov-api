import { EventEmitter } from "node:events"

export interface TaskEvent{
    id: number
    taskId: string
    queue: string
    label: string
    status: 'queued' | 'active' | 'completed' | 'failed'
    at: string
    error?: string
}

class TaskEventHub extends EventEmitter{
    private seq = 0
    private buffer: TaskEvent[] = []

    publish(e: Omit<TaskEvent, 'id' | 'at'>, opts?: {buffer?: boolean}){
        const event: TaskEvent = {
            ...e, 
            id: ++this.seq,
            at: new Date().toISOString()
        }
        if(opts?.buffer !== false){
            this.buffer.push(event)
            if(this.buffer.length > 200){
                this.buffer.shift()
            }
        }
        
        this.emit('task', event)
    }

   since(lastId: number){
    return this.buffer.filter(e => e.id > lastId)
   } 
}

export const taskEvents = new TaskEventHub()
taskEvents.setMaxListeners(0)