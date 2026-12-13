import type { Types } from "mongoose";
import type { IUser } from "../../modules/user/user.types";
import type { signUpData } from "../../modules/user/user.validation";
import { userModel } from "../models/user.model";
import { BaseRepo } from "./base.repo";





export class UserRepo extends BaseRepo<IUser> {
    constructor() {
        super(userModel)
    }
    // async create(data: Omit<signUpData, "confirmPassword">) {
    //     return await this.model.create(data);
    // }
    // async create(data: Partial<IUser>) {
    //     return await this.model.create(data);
    // }

    async findByEmail(email: string) {
        return await this.model.findOne({ email })
    }
    async findByEmailOrUserName(email: string, userName: string) {
        return await this.model.findOne({
            $or: [
                { email },
                { userName }
            ]
        })
    }
    async findById(id: string | Types.ObjectId) {
        return await this.model.findById(id)
    }
}