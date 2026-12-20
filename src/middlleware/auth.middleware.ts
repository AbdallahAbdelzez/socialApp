import type { Types } from "mongoose";
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } from "../config/config";
import { UserRepo } from "../DB/repo/user.repo";
import { UnAuthorizedEXception } from "../utls/error.handel"
import jwt from "jsonwebtoken";
import { redisClient } from "../DB/redis.connection";
import { userSessionJwtIdKey } from "../utls/redis.services";
import type { NextFunction, Request, Response } from "express";
import type { HUser } from "../modules/user/user.types";
export enum TokenEnum {
    access,
    refresh
}

declare module "express-serve-static-core" {
    interface Request {
        user?: HUser
        jti?: string
    }
}

const userRepo = new UserRepo()
export const decodeToken = async ({ authorization, tokenType = TokenEnum.access }: { authorization?: string | undefined, tokenType?: TokenEnum }) => {
    if (!authorization || !authorization.startsWith("Bearer")) {
        throw new UnAuthorizedEXception("in_valid token")
    }
    const token = authorization.split(" ")[1]

    if (!token) {
        throw new UnAuthorizedEXception("in_valid token")
    }

    const payload = jwt.verify(token,
        tokenType == TokenEnum.access ?
            ACCESS_TOKEN_SECRET :
            REFRESH_TOKEN_SECRET
    ) as jwt.JwtPayload & { email: string, _id: string | Types.ObjectId }
    payload._id
    const user = await userRepo.findById(payload._id)
    if (!user) {
        throw new UnAuthorizedEXception("not found user")
    }
    if (!user.confirmedAt) {
        throw new UnAuthorizedEXception("confirm your account")
    }
    const { jti } = payload
    if (!jti) {
        throw new UnAuthorizedEXception("in_valid token")
    }
    const redisJti = await redisClient.get(userSessionJwtIdKey(user._id, jti))
    if (!redisJti) {
        throw new UnAuthorizedEXception("in_valid token")
    }
    return {
        user,
        jti
    }
}


export const auth = async (req: Request, res: Response, next: NextFunction) => {
    const { authorization } = req.headers
    const { jti, user } = await decodeToken({ authorization })
    req.user = user
    req.jti = jti
    next()
}
export const graphQLAuth = async (authorization: string) => {
    console.log(authorization)
    const { jti, user } = await decodeToken({ authorization })
    return {
        jti,
        user
    }
}