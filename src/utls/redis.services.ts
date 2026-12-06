import type { Types } from "mongoose"


export const userPrefixKey = (userId: string | Types.ObjectId) => `users:${userId}:otp`

export const confirmEmailKey = (userId: string | Types.ObjectId) => `${userPrefixKey(userId)}:confirmEmail`

export const resendOtpKey = (userId: string | Types.ObjectId) => `${userPrefixKey(userId)}:resend`


export const attempsKey = (userId: string | Types.ObjectId) => `${userPrefixKey(userId)}:attempts`
export const attempsBlockKey = (userId: string | Types.ObjectId) => `${userPrefixKey(userId)}:blok`
export const attempsBlockCountKey = (userId: string | Types.ObjectId) => `${userPrefixKey(userId)}:blockCount`





// redis.services.ts
export const forgetPassKey = (userId: Types.ObjectId | string) =>
    `${userPrefixKey(userId)}:forgetPass`
export const userSessionJwtIdPrefixKey = (userId: string | Types.ObjectId) => `users:${userId}:session`

export const userSessionJwtIdKey = (userId: string | Types.ObjectId, jwtid: string) => `${userSessionJwtIdPrefixKey(userId)}:${jwtid}`