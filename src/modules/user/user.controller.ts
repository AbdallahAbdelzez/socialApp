import { Router } from "express"
import { userService } from "./user.services"
import { successRes } from "../../utls/success.res"
import { auth } from "../../middlleware/auth.middleware"
import { StorageTypeEnum, uploadeFile } from "../../utls/multer/uploadFile"
import { BadRequestEXception, NotFoundEXception } from "../../utls/error.handel"
import { HUser } from "./user.types"
import { promisify } from "node:util"
import { pipeline } from "node:stream"
import s3Services from "../../utls/aws/s3.services"
import { validation } from "../../middlleware/validation.middleWare"
import { loginSchema, resetPassSchema, sendFriendRequestSchema, signUpSchema } from "./user.validation"
import { Types } from "mongoose"
import { fileCheck } from "../../utls/multer/fileCheck"
import { notificationService } from "../../utls/firebase/notication.services"


const createWritePipe = promisify(pipeline)


const router = Router()

export const routes = {
    base: "/users",
    signup: "/signup", //POST
    login: "/login", //POST
    profile: "/me", //GET
    refreshToken: "/refersh-token", //POST
    googleSignup: "/signup/gmail", //POST
    confirmEmail: "/confirm-email", //PATCH
    forgetPass: "/forget-password", //PATCH
    resetPass: "/reset-password", //PATCH
    profileImage: "/profile-image", //PATCH
    profileImageLocal: "/profile-image-local", //PATCH
    uploadeMultiFile: "/uploade/multi/file", //PATCH
    getFile: "/get/file/*key", //GET
    largeFile: "/large/file", //GET
    logoutFromAllDevices: "/logout-from-all-devices", //POST
    logoutFroumOneDevice: "/logout-from-one-device", //POST
    resentConfirmEmailOtp: "/resent-confirm-email-otp", //POST
    sendFriendRequest: "/friend-request", //POST
    listFriendRequest: "/friend-request", //GET
    friendReqRes: "/friend-request", //PATCH
    sendNotification:"/send-notification",
    presigned:"/presigned"
}


router.post(routes.signup, validation(signUpSchema), successRes(async (req, res) => {
    const { body } = req
    const { data } = await userService.signupService(body)
    return {
        data
    }
}))
router.post(routes.login, validation(loginSchema), successRes(async (req, res) => {
    const { identifier, password } = req.body
    const { data } = await userService.loginServices({ identifier, password })
    return {
        data
    }
}))
router.post(routes.refreshToken, successRes(async (req, res) => {
    const authorization = req.headers.authorization
    const { data } = await userService.refreshToken(authorization)
    return {
        data
    }
}))
router.get(routes.profile, auth, successRes(async (req, res) => {
    const data = req.user
    return {
        data: { data }
    }
}))
router.post(routes.googleSignup, successRes(async (req, res) => {
    const { data, statusCode } = await userService.googleLogin(req.body.idToken)
    return {
        data,
        status: statusCode
    }
}
))
router.patch(routes.confirmEmail, successRes(async (req, res) => {
    const { email, otp } = req.body
    const { data } = await userService.confirmEmail(email, otp)
    return {
        data,
        status: 200
    }
}))
router.patch(routes.forgetPass, successRes(async (req, res) => {
    const { email } = req.body

    const { data } = await userService.forgetPassSendOtp(email)

    return {
        data,
        msg: "otp sent to email if exist"
    }
}))
router.patch(routes.resetPass, validation(resetPassSchema), successRes(async (req, res) => {
    const { email, otp, password } = req.body

    const { data } = await userService.resetPassword(email, otp, password)


    return {
        data
    }
}))
router.post(routes.logoutFromAllDevices, auth, successRes(async (req, res) => {
    if (!req.user?._id) {
        throw new BadRequestEXception()
    }
    const userId = req.user._id
    await userService.logoutFromAllDevices(userId)
    return {
        msg: "logout froum all devices"
    }
}))
router.post(routes.logoutFroumOneDevice, auth, successRes(async (req, res) => {
    if (!req.user?._id || !req.jti) {
        throw new BadRequestEXception()
    }
    const userId = req.user._id

    const jti = req.jti
    await userService.logout(userId, jti)
    return {
        msg: "logged out"
    }
}))
router.post(routes.resentConfirmEmailOtp, successRes(async (req, res) => {
    const { email } = req.body
    const { data } = await userService.resentConfirmEmailOtp(email)
    return {
        data
    }
}))
router.patch(routes.profileImageLocal,
    auth,
    uploadeFile({ storgeType: StorageTypeEnum.HARD }).single("image"),
    fileCheck(StorageTypeEnum.HARD ),
    successRes(async (req, res) => {
        if (!req.file) {
            throw new BadRequestEXception("image is required")
        }
        const filePath = req.file.path;
        if (!req.user) {
            throw new NotFoundEXception("user not found")
        }
        req.user.profileImage = filePath
        await req.user.save()
        return {
            data: {}
        }
    })
) //storge in local (multer) 
router.patch(routes.profileImage,
    auth,
    uploadeFile({ storgeType: StorageTypeEnum.MEMORY }).single("image"),
    fileCheck(StorageTypeEnum.MEMORY),
    successRes(async (req, res) => {
        if (!req.file) {
            throw new BadRequestEXception("image is required")
        }
        const { data } = await userService.updateProfileImageService(req.user as HUser, req.file)
        return {
            data: { data }
        }
    })
)  //storge in aws (s3) 
router.patch(routes.uploadeMultiFile,
    auth,
    uploadeFile({ storgeType: StorageTypeEnum.MEMORY }).array("image"),
    fileCheck(StorageTypeEnum.MEMORY),
    successRes(async (req, res) => {
        if (!req.files?.length) {
            throw new BadRequestEXception("image is required")
        }
        const { data } = await userService.uploadeMultiFileService(req.user as HUser, req.files as Express.Multer.File[])
        return {
            data: { data }
        }
    })
)

router.get(routes.getFile, successRes(
    async (req, res) => {
        const key = req.params.key

        if (!key) {
            throw new BadRequestEXception("File key is required")
        }

        const filePath = Array.isArray(key) ? key.join("/") : key

        const { Body } = await s3Services.getFile({ Key: filePath })
        createWritePipe(Body as NodeJS.ReadableStream, res)
        return {}
    }
))

router.get(routes.largeFile,
    auth,
    uploadeFile({ storgeType: StorageTypeEnum.HARD, dest: "large" }).single("large"),
    successRes(
        async (req, res) => {
            const file = req.file as Express.Multer.File
            const data = await s3Services.uploadLargFile({
                file
            })
            return {
                data
            }
        }
    )
)

router.route(routes.sendFriendRequest)
    .post(
        auth,
        validation(sendFriendRequestSchema),
        successRes(async (req, res) => {
            const { data } = await userService.sendFriendRequest(req.user?._id as Types.ObjectId, req.body.to)

            return {
                data
            }
        })
    )
    .get(
        auth,
        successRes(async (req, res) => {
            const { data } = await userService.listFriendRequest(req.user?._id as Types.ObjectId)

            return {
                data
            }
        })
    ).patch(
        auth,
        successRes(async (req, res) => {
            const userId = req.user?._id as Types.ObjectId
            const { friendReq, status } = req.body
            const { data } = await userService.friendRequestResponse(userId, friendReq, status)
            return {
                data
            }
        })
    )
router.post(routes.sendNotification,successRes(async(req,res)=>{
    const token = req.body.token
    await notificationService.sendNotification({
        token,
        notification:{
            title:"test",
            body:"lorem10000"
        }
    })
    return{
       data:token 
    }
}))    

router.post(routes.presigned, auth, successRes(
    async (req, res) => {
        const { data } = await userService.presignerCreate(req.body.filename, req.body.contentType, req.user?._id as Types.ObjectId)
        return {
            data
        }
    }
))







export default router