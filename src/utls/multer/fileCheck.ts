import { NextFunction, Request, Response } from "express"
import { image_mime_types, StorageTypeEnum } from "./uploadFile"
import { fileTypeFromBuffer, fileTypeFromFile } from "file-type"
import { BadRequestEXception } from "../error.handel"
import { unlink } from "fs/promises"


export const fileCheck = (storgeType = StorageTypeEnum.HARD) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const file = req.file as Express.Multer.File
        if (!file) throw new BadRequestEXception("image is required")
        let data
        if (storgeType == StorageTypeEnum.HARD) {
            data = await fileTypeFromFile(file.path)
        } else {
            data = await fileTypeFromBuffer(file.buffer)
        }

        if (!data) {
            throw new BadRequestEXception("file type not included")
        }
        const mimeType = data.mime
        if (!image_mime_types.includes(mimeType)) {
            if (file?.path) {
                await unlink(file.path).catch(() => { })
            }
            throw new BadRequestEXception("file type not included")
        }
        next()
    }
}