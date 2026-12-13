import type { HydratedDocument, Types } from "mongoose";

export enum GenderEnum {
    male,
    female
}
export enum ProviderEnum {
    system,
    google
}
export enum RoleEnum {
    user,
    admin
}
export interface IUser {
    firstName: string,
    lastName: string,
    email: string,
    password?: string,
    phone?: string | undefined,
    age?: number | undefined,
    profileImage?: string,
    images: string[],
    gender: GenderEnum,
    provider: ProviderEnum,
    role: RoleEnum,
    bio?: String | undefined,
    userName?: string,
    confirmedAt: Date | number,
    blockedAt: Date,
    fullname: string,
    deleteAt: Date,
    otp?: {
        code: string,
        expirein: Date
    }

}

export type HUser = HydratedDocument<IUser>

export enum FriendRequestEnum {
    pending,
    accepted,
    rejected
}

export interface IFriendRequest {
    to: Types.ObjectId
    from: Types.ObjectId
    status: FriendRequestEnum
}

export type HFriendRequest = HydratedDocument<IFriendRequest>