import multer, { diskStorage, memoryStorage } from "multer"
import fs from "fs/promises"

export enum StorageTypeEnum {
    HARD,
    MEMORY
}

export const uploadeFile = (
    { dest = "/general", storgeType = StorageTypeEnum.HARD
    }: {
        dest?: string, storgeType?: StorageTypeEnum
    }) => {
    let storage
    if (storgeType == StorageTypeEnum.HARD) {
        storage = diskStorage({
            destination: async (req, file, cb) => {
                const userId = req.user?._id || ""
                const folderName = `./uploads/${dest}/${userId}`
                try {
                    await fs.access(folderName)
                } catch (error) {
                    await fs.mkdir(folderName, {
                        recursive: true
                    })
                }
                cb(null, folderName)
            },
            filename: (req, file, cb) => {
                const userName = req.user?.userName || ""
                const fileName = userName + "-" + Date.now() + "-" + file.originalname
                cb(null, fileName)
            }
        })
    } else {
        storage = memoryStorage()
    }


    return multer({
        storage
    })
}