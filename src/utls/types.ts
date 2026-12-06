import type { Request } from "express";
import type { HUser } from "../modules/user/user.types";




export interface IRequest extends Request{
    jti?:string
    user?:HUser
}