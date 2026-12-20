import { GetObjectCommand, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { ACCESS_KEY_ID, APPLICATION_NAME, BUCKET_NAME, REGION, SECRET_ACCESS_KEY } from "../../config/config"
import { nanoid } from "nanoid"
import { BadRequestEXception } from "../error.handel"
import { Upload } from "@aws-sdk/lib-storage"
import { createReadStream, rmdir } from "fs"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";



class S3Config {
    private S3Client: S3Client

    constructor() {
        this.S3Client = new S3Client({
            region: REGION,
            credentials: {
                accessKeyId: ACCESS_KEY_ID,
                secretAccessKey: SECRET_ACCESS_KEY
            }
        })
    }
    private key(path: string, name: string) {
        return `${APPLICATION_NAME}/${nanoid(10)}/${path}/${name}`
    }
    async uploadeFile(
        {
            Bucket = BUCKET_NAME,
            path = "public",
            file,
            ACL = ObjectCannedACL.private
        }: {
            Bucket?: string,
            path?: string,
            file: Express.Multer.File
            ACL?: ObjectCannedACL
        }
    ) {
        const command = new PutObjectCommand({
            Bucket,
            Key: this.key(path, file.originalname),
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype
        })
        await this.S3Client.send(command)
        if (!command.input.Key) {
            throw new BadRequestEXception("file interrupted")
        }
        return command.input.Key
    }
    async uploadeFiles(
        {
            Bucket = BUCKET_NAME,
            path = "public",
            files,
            ACL = ObjectCannedACL.private
        }: {
            Bucket?: string,
            path?: string,
            files: Express.Multer.File[]
            ACL?: ObjectCannedACL
        }
    ) {
        const Keys: string[] = []
        for (const file of files) {
            const key = await this.uploadeFile({
                Bucket,
                path,
                ACL,
                file
            })
            Keys.push(key)
        }
        return Keys
    }
    async getFile(
        {
            Bucket = BUCKET_NAME,
            Key = "public",
        }: {
            Bucket?: string,
            Key: string,

        }
    ) {
        const command = new GetObjectCommand({
            Bucket,
            Key
        })
        return await this.S3Client.send(command)
    }
    async uploadLargFile(
        {
            Bucket = BUCKET_NAME,
            path = "public",
            file,
            ACL = ObjectCannedACL.private,
            partSize = 5
        }: {
            Bucket?: string,
            path?: string,
            file: Express.Multer.File,
            ACL?: ObjectCannedACL,
            partSize?: number
        }
    ) {
        const upload = new Upload({
            client: this.S3Client,
            params: {
                Bucket,
                Key: this.key(path, file.originalname),
                ACL,
                Body: createReadStream(file.path),
                ContentType: file.mimetype
            },
            partSize: partSize * 1024 * 1024
        })

        upload.on("httpUploadProgress", (progress) => {
            console.log("large file upload progress is", progress)
        })
        const result = await upload.done()
        if (!result.Key) {
            throw new BadRequestEXception("file interrupted")
        }
        rmdir(file.path, () => {
            console.log("file removed")
        })
        return result.Key
    }
    async createPresignedURL({
        Bucket = BUCKET_NAME,
        path = "public",
        filename,
        ContentType,
        expiresIn = 30
    }: {
        Bucket?: string,
        path?: string,
        filename: string,
        ContentType: string
        expiresIn?: number

    }) {
        const key = this.key(path, filename)
        const command = new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: key,
            ContentType
        })

        const url = await getSignedUrl(this.S3Client, command, {
            expiresIn
        })
        return {
            url,
            key: command.input.Key
        }
    }
}


export default new S3Config 