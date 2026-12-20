// import { uploadeFile } from './../../utls/multer/uploadFile';
import { redisClient } from "../../DB/redis.connection";
import { UserRepo } from "../../DB/repo/user.repo";
import { random } from "../../utls/email/creatOtp";
import { otpConfirmationTemplate } from "../../utls/email/emailTemplate";
import { sendEmail } from "../../utls/email/sendEmail";
import { AppError, BadRequestEXception, NotFoundEXception, UnAuthorizedEXception } from "../../utls/error.handel";
import { attempsBlockCountKey, attempsBlockKey, attempsKey, confirmEmailKey, forgetPassKey, resendOtpKey, userPrefixKey, userSessionJwtIdKey, userSessionJwtIdPrefixKey } from "../../utls/redis.services";
import { compareHash, createHash } from "../../utls/scurity/hash";
import { FriendRequestEnum, IUser, ProviderEnum, type HUser } from "./user.types";
import type { loginData, signUpData } from "./user.validation";
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET, CLIENT_ID, REFRESH_TOKEN_SECRET } from "../../config/config";
import { nanoid } from "nanoid";
import { decodeToken, TokenEnum } from "../../middlleware/auth.middleware";
import s3Services from "../../utls/aws/s3.services";
import { OAuth2Client } from "google-auth-library";
import { Types } from "mongoose";
import { FriendRequestRepo } from "../../DB/repo/friendRequest.repo";
const googlClient = new OAuth2Client()



class UserService {

    private userRepo = new UserRepo()
    private friendRequestRepo = new FriendRequestRepo()

    constructor() { }
    async signupService(data: signUpData) {
        const isExist = await this.userRepo.findByEmailOrUserName(
            data.email,
            data.userName
        )

        if (isExist) {
            throw new BadRequestEXception(`${isExist.email == data.email ? "email" : "userNmae"} already exist`)
        }
        const user = await this.userRepo.create({
            fullname: data.fullname,
            email: data.email,
            password: data.password,
            gender: data.gender,
            phone: data.phone,
            bio: data.bio,
            age: data.age,
            userName: data.userName,
        })

        const otp = random(6)
        await sendEmail({
            to: data.email,
            subject: "Confirm Your Email - Social App ",
            html: otpConfirmationTemplate({
                name: data.fullname,
                otp
            })
        })

        const redisKey = confirmEmailKey(user._id)
        await redisClient.set(redisKey, await createHash(otp), {
            expiration: {
                type: "EX",
                value: 5 * 60
            }
        })
        await redisClient.set(resendOtpKey(user._id), 0, {
            expiration: {
                type: "EX",
                value: 60
            }
        })
        await redisClient.incr(attempsKey(user._id))
        return {
            data: user
        }
    }
    async loginServices({ identifier, password }: loginData) {
        const user = await this.userRepo.findOne({
            $or: [
                { email: identifier },
                { userName: identifier }
            ]
        })


        if (!user) {
            throw new BadRequestEXception("invalid credential x")
        }

        if (user.provider > ProviderEnum.system || !user.password) {
            throw new BadRequestEXception("use your provider")
        }

        const isPasswordMatch = await compareHash(password, user.password)
        if (!isPasswordMatch) {
            throw new BadRequestEXception("invalid credential")
        }
        const jwtid = nanoid()
        // console.log(jwtid)
        const accessToken = jwt.sign({
            _id: user._id,
            email: user.email
        }, ACCESS_TOKEN_SECRET, {
            expiresIn: "30M",
            jwtid
        })
        const refreshToken = jwt.sign({
            _id: user._id,
            email: user.email
        }, REFRESH_TOKEN_SECRET, {
            expiresIn: "7D",
            jwtid
        })


        await redisClient.set(userSessionJwtIdKey(user._id, jwtid), jwtid, {
            expiration: {
                type: "EX",
                value: 7 * 24 * 60 * 60
            }
        })
        return {
            data: {
                accessToken,
                refreshToken
            }
        }
    }
    async refreshToken(authorization: string | undefined) {
        const { user, jti } = await decodeToken({ authorization, tokenType: TokenEnum.refresh })
        const accessToken = jwt.sign({
            _id: user._id,
            email: user.email
        }, ACCESS_TOKEN_SECRET, {
            expiresIn: "30M",
            jwtid: jti
        })
        return {
            data: {
                accessToken
            }
        }
    }
    async googleLogin(token: string) {
        const ticket = await googlClient.verifyIdToken({
            idToken: token,
            audience: CLIENT_ID
        })
        const payload = ticket.getPayload()

        if (!payload) {
            throw new BadRequestEXception("Invalid Google Token")
        }
        if (!payload.email || !payload.name || !payload.picture) {
            throw new Error("Missing Google user information")
        }




        const { email, name, picture } = payload

        let user = await this.userRepo.findOne({ email })
        let statusCode = 200

        if (user) {
            if (user.provider !== ProviderEnum.google) {
                throw new UnAuthorizedEXception("use your provider")
            }

        } else {
            statusCode = 201
            user = await this.userRepo.create({
                email,
                fullname: name,
                profileImage: picture,
                provider: ProviderEnum.google,
                confirmedAt: Date.now()
            })
        }
        const accessToken = jwt.sign({
            _id: user._id,
            email: user.email
        }, ACCESS_TOKEN_SECRET, {
            expiresIn: "15M"
        })
        const refreshToken = jwt.sign({
            _id: user._id,
            email: user.email
        }, REFRESH_TOKEN_SECRET, {
            expiresIn: "7D"
        })
        return {
            data: {
                accessToken,
                refreshToken
            },
            statusCode

        }
    }
    async confirmEmail(email: string, otp: string) {
        const user = await this.userRepo.findOne({
            email,
            confirmedAt: {
                $exists: false
            }
        })
        if (!user) {
            throw new NotFoundEXception()
        }

        await this.checkOtp(user, otp)

        user.confirmedAt = Date.now()
        await user.save()
        return {
            data: {
                user
            }
        }
    }
    async checkOtp(user: HUser, otp: string) {
        const isBlocked = await redisClient.get(attempsBlockKey(user._id))
        if (isBlocked) {
            const blockedTtl = await redisClient.ttl(attempsBlockKey(user._id))
            throw new AppError(`try again after ${Math.ceil(blockedTtl / 60)} M`, 400)
        }

        const hashedOtp = await redisClient.get(confirmEmailKey(user._id))
        if (!hashedOtp) {
            throw new AppError("invalid or expired otp", 400)
        }

        const isOtpCorrect = await compareHash(otp, hashedOtp)
        if (!isOtpCorrect) {
            const attempts = await redisClient.incr(attempsKey(user._id))
            if (attempts >= 5) {
                const blockCount = await redisClient.incr(attempsBlockCountKey(user._id))
                const blockSeconds = this.clacBlockSecend(blockCount)
                await redisClient.set(attempsBlockKey(user._id), 0, {
                    expiration: { type: "EX", value: blockSeconds },
                })
                await redisClient.set(attempsKey(user._id), 0)
                throw new AppError(`try again after ${Math.ceil(blockSeconds / 60)} M`, 400)
            }
            throw new AppError(`Invalid OTP. ${5 - attempts} attempts remaining`, 400)
        }

        await redisClient.del([
            attempsKey(user._id),
            attempsBlockKey(user._id),
            attempsBlockCountKey(user._id),
        ])
    }
    clacBlockSecend(count: number): number {
        const blockMinsArr = [5, 15, 60, 300, 1440]
        const mins = blockMinsArr[Math.min(Math.max(count, 1), blockMinsArr.length) - 1] ?? 1440
        return mins * 60
    }
    async forgetPassSendOtp(email: string) {
        const user = await this.userRepo.findOne({ email })
        if (!user) {
            return { data: {} }
        }
        const key = forgetPassKey(user._id)

        // امنع إعادة الإرسال لو فيه OTP لسه صالح
        const ttl = await redisClient.ttl(key)
        if (ttl > 0) {
            throw new AppError(`wait ${Math.ceil(ttl / 60)} minutes to resend otp`, 429)
        }
        const otp = random(6)
        await redisClient.set(key, await createHash(otp), {
            expiration: { type: "EX", value: 5 * 60 },
        })

        sendEmail({
            to: email,
            subject: "Reset Your Password - Saraha App",
            html: otpConfirmationTemplate({
                name: user.firstName + " " + user.lastName,
                otp
            })
        })

        return {
            data: {

            }
        }
    }
    async resetPassword(email: string, otp: string, password: string) {
        const user = await this.userRepo.findOne({ email })
        if (!user) {
            throw new AppError("invalid or expired otp", 400)
        }

        await this.checkOtp(user, otp)
        user.password = await createHash(password)
        await user.save()

        return {
            data: {}
        }
    }
    async logout(userId: string | Types.ObjectId, jti: string) {
        // const user = await this.userRepo.findById(userId)
        // if (!user) {
        //     throw new NotFoundEXception()
        // }
        const deleteCount = await redisClient.del(userSessionJwtIdKey(userId, jti))
        if (deleteCount < 1) {
            throw new AppError("already logged out", 403)
        }
        return {
            data: {

            }
        }
    }
    async logoutFromAllDevices(userId: string | Types.ObjectId) {
        const keys: string[] = []
        // ندوّر في Redis على الجلسات بدفعات صغيرة (آمن في الإنتاج)
        for await (const batch of redisClient.scanIterator({
            // 3) النمط: كل مفتاح بيبدأ بـ "بادئة جلسات المستخدم" وبعدها أي حاجة (*)
            MATCH: userSessionJwtIdPrefixKey(userId) + "*",
            // 4) تلميح: افحص حوالي 100 مفتاح في كل لفة
            COUNT: 100,
        })) {
            // 5) ضيف اللي لقيناه للمصفوفة
            //    لو batch مصفوفة نفرّدها، ولو نص واحد نلفّه في مصفوفة (عشان اختلاف إصدارات المكتبة)
            keys.push(...(Array.isArray(batch) ? batch : [batch]))
        }
        if (keys.length) {
            await redisClient.del(keys)
        }
        return { data: {} }
    }
    async resentConfirmEmailOtp(email: string) {
        const user = await this.userRepo.findOne({
            email,
            confirmedAt: {
                $exists: false
            }
        })
        if (!user) {
            return { data: {} }
        }
        const userId = user._id

        const cannotResend = (await redisClient.get(resendOtpKey(userId))
            || await redisClient.get(attempsBlockKey(userId)))

        if (cannotResend) {
            throw new AppError("wait", 404)
        }
        const attempts = await redisClient.incr(attempsKey(user._id))
        if (attempts >= 5) {
            const blockCount = await redisClient.incr(attempsBlockCountKey(user._id))
            await redisClient.set(attempsBlockKey(user._id), 0, {
                expiration: {
                    type: "EX",
                    value: this.clacBlockSecend(blockCount)
                }
            })

            await redisClient.set(attempsKey(user._id), 0)
        } else {
            await redisClient.set(resendOtpKey(user._id), 0, {
                expiration: {
                    type: "EX",
                    value: 60
                }
            })
        }
        const otp = random(6)
        sendEmail({
            to: email,
            subject: "Confirm Your Email - Saraha App ",
            html: otpConfirmationTemplate({
                name: user.firstName,
                otp
            })
        })
        const redisKey = confirmEmailKey(user._id)
        await redisClient.set(redisKey, await createHash(otp), {
            expiration: {
                type: "EX",
                value: 5 * 60
            }
        })
        return {
            data: {

            }
        }

    }

    async updateProfileImageService(
        user: HUser,
        file: Express.Multer.File
    ) {
        const path = await s3Services.uploadeFile({
            path: `${user._id}/profile-image`,
            file
        })

        user.profileImage = path

        await user.save()

        return { data: { profileImage: user.profileImage } }
    }

    async uploadeMultiFileService(
        user: HUser,
        files: Express.Multer.File[]
    ) {
        const paths = await s3Services.uploadeFiles({
            path: `${user._id}/profile-image`,
            files
        })

        user.images = paths

        await user.save()

        return { data: { profileImage: user.profileImage } }
    }

    async sendFriendRequest(from: Types.ObjectId, to: Types.ObjectId) {
        const user = await this.userRepo.findOne({
            _id: to
        })
        if (!user) {
            throw new NotFoundEXception()
        }
        const friendRequest = await this.friendRequestRepo.create({
            from,
            to
        })
        return {
            data: {
                friendRequest
            }
        }
    }

    async listFriendRequest(userId: Types.ObjectId) {
        const friendRequest = await this.friendRequestRepo.find({
            $or: [
                { to: userId },
                { from: userId },
            ],
            status: FriendRequestEnum.pending
        }, {
            populate: [
                {
                    path: "from",
                    match: {
                        _id: {
                            $ne: userId
                        }
                    }
                },
                {
                    path: "to",
                    match: {
                        _id: {
                            $ne: userId
                        }
                    }
                }
            ]
        })
        // const friends = friendRequest.map(req =>{
        //     return req.to ||req.from
        // }) //not return null
        return {
            data: {
                friendRequest
            }
        }
    }

    async friendRequestResponse(userId: Types.ObjectId, friendReq: Types.ObjectId, status: FriendRequestEnum.accepted | FriendRequestEnum.rejected) {
        const friendRequest = await this.friendRequestRepo.findOne({
            _id: friendReq,
            to: userId
        })
        if (!friendRequest) {
            throw new NotFoundEXception()
        }
        if (friendRequest.status != FriendRequestEnum.pending) {
            throw new BadRequestEXception("friend request not pending")
        }
        friendRequest.status = status
        await friendRequest.save()
        return {
            data: {
                friendRequest
            }
        }
    }
    async presignerCreate(filename: string, contentType: string, userId: string | Types.ObjectId) {
        const { key, url } = await s3Services.createPresignedURL({
            filename,
            ContentType: contentType,
            path: `presigned/${userId}/profileImage`
        })
        return {
            data: {
                key,
                url
            }
        }
    }
}


export const userService = new UserService();

