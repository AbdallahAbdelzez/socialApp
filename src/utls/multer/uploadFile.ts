import multer, { diskStorage, memoryStorage } from "multer"
import fs from "fs/promises"

export enum StorageTypeEnum {
    HARD,
    MEMORY
}
export const image_mime_types = [
    "image/jpeg",    // .jpg, .jpeg
    "image/png",     // .png
    "image/webp",    // .webp
    "image/gif",     // .gif
    "image/svg+xml", // .svg
    "image/avif",    // .avif
    "image/apng",    // .apng
    "image/bmp",     // .bmp
    "image/tiff",    // .tif, .tiff
    "image/x-icon",  // .ico
    "image/heic",    // .heic (Apple devices)
    "image/heif"     // .heif (Apple devices)
];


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
    const fileFilter: multer.Options["fileFilter"] = (req, file, cb) =>{
        const { mimetype } = file
        if (!image_mime_types.includes(mimetype)) {
            cb(new Error("file type not included"))
        } else {
            cb(null, true)
        }
    }

    return multer({
        storage,
        fileFilter
    })
}