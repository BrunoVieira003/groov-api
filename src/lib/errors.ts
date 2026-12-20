export class MethodNotAllowed extends Error{
    status = 405

    constructor(message: string = "Method Not Allowed") {
    super(message)
  }
}