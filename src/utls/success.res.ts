import type { Request, Response, NextFunction } from "express"

// export const successRes = ({ res, data = {}, msg = "DONE", status = 200 }: { res: Response, data: object, msg?: string, status?: number }) => {
//     return res.status(status).json({
//         msg,
//         data,
//         status,
//         timstamp: new Date().toISOString()
//     })
// }

interface retHandler {
    data?: Object,
    msg?: string,
    status?: number
}

export const successRes = (
    handler: (req: Request, res: Response, next?: NextFunction)
        => Promise<retHandler> | retHandler
) => {
    return async (req: Request, res: Response, next?: NextFunction) => {
        const { data = {}, msg = "DONE", status = 200 } = await handler(req, res, next)
        return res.status(status).json({
            msg,
            data,
            status,
            timstamp: new Date().toISOString()
        })
    }
}