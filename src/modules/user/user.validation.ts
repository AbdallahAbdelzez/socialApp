import z from "zod"
import { GenderEnum } from "./user.types"
import { isObjectId } from "../../utls/validation/validation.utils"



export const signUpSchema = {
    body: z.strictObject({
        fullname: z.string(),
        email: z.email(),
        phone: z.string(),
        password: z.string().min(8),
        age: z.number().min(18).optional(),
        gender: z.enum(GenderEnum),
        userName: z.string(),
        bio: z.string().optional(),
        confirmPassword: z.string(),
        profileImage: z.string().optional(),
        // provider: ProviderEnum;
    }).refine((arg) => arg.password == arg.confirmPassword, {
        error: "password missMatch",
        path: ["password", "confirmPassword"]
    })
}
export type signUpData = z.infer<typeof signUpSchema.body>

export const loginSchema = {
    body: z.strictObject({
        password: z.string().min(8),
        identifier: z.string()
    })
}
export type loginData = z.infer<typeof loginSchema.body>


export const resetPassSchema = {
    body: z.strictObject({
        password: z.string().min(8),
        confirmPassword: z.string().min(8),
        otp: z.string().min(6).max(6)
    }).refine((arg) => arg.password == arg.confirmPassword, {
        error: "password missMatch",
        path: ["password", "confirmPassword"]
    })
}

export const sendFriendRequestSchema = {
    body: z.strictObject({
        to: isObjectId()
    })
}
export type sendFriendRequestData = z.infer<typeof sendFriendRequestSchema.body>

export const welcomSchema = z.strictObject({
    name: z.string().min(3)
})