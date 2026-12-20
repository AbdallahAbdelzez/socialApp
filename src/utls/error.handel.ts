export interface IError extends Error {
    statusCode: number
}


export class AppError extends Error {
    constructor(msg: string, private statusCode: number = 500, private details?: unknown) {
        super(msg)
    }
}
export class NotFoundEXception extends AppError {
    constructor(msg: string = "not found") {
        super(msg, 404)
    }
}
export class ForbiddenException extends AppError {
    constructor(msg: string = "Forbidden") {
        super(msg, 403)
    }
}
export class BadRequestEXception extends AppError {
    constructor(msg: string = "Bad request", details?: unknown) {
        super(msg, 400, details)
    }
}
export class UnAuthorizedEXception extends AppError {
    constructor(msg: string = "Un Authorized") {
        super(msg, 401)
    }
}

export class ValidationException extends AppError {
    constructor(details: unknown, msg: string = "validation error") {
        super(msg, 400, details)
    }
}

