import { model, Schema, type HydratedDocument } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum, type IUser } from "../../modules/user/user.types";
import { deCryption, encryption } from "../../utls/scurity/encryption";
import { createHash } from "../../utls/scurity/hash";



const userSchema = new Schema<IUser>(
    {
        firstName: {
            type: String,
            required: true,
        },
        lastName: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
        },
        password: {
            type: String,
            required: function (this: IUser) {
                return this.provider == ProviderEnum.system ? true : false
            }
        },
        phone: {
            type: String,
            set(value: string) {
                // return "0"
                return encryption(value)
            },
            get(value: string) {
                // return "0"
                return deCryption(value)
            },
            unique: true,
        },
        age: Number,
        profileImage: {
            type: String,
        },
        images: {
            type: [
                {
                    secure_url: {
                        type: String
                    },
                    public_id: {
                        type: String
                    }
                }
            ],
            _id: false
        },
        gender: {
            type: Number,
            enum: GenderEnum
        },
        provider: {
            type: Number,
            enum: ProviderEnum,
            default: ProviderEnum.system
        },
        role: {
            type: Number,
            enum: RoleEnum,
            default: RoleEnum.user
        },
        bio: String,
        userName: {
            type: String,
            required: function (this: IUser) {
                return this.provider == ProviderEnum.system ? true : false
            },
            // sparse: true بيخلي الـ index يتجاهل الـ documents اللي الحقل مش موجود فيها، فمش بيتحسبوا في اختبار الـ unique.
            unique: true
        },
        confirmedAt: {
            type: Date
        },
        otp: {
            code: { type: String },
            expirein: { type: Date }
        },
        blockedAt: Date,
        deleteAt: {
            type: Date
        }
        // otp: otpSchema

    },
    {
        timestamps: true,
        strict: true,
        strictQuery: true,
        optimisticConcurrency: true,
        toJSON: {
            virtuals: true,
            getters: true,
            transform(doc, ret) {
                delete ret.password
                delete (ret as IUser & { id?: string }).id
                return ret
            }
        },
        toObject: {
            virtuals: true,
            getters: true,
            transform(doc, ret) {
                delete (ret as IUser & { id?: string }).id
                return ret
            }
        },
        virtuals: {
            fullname: {
                get(this: IUser) {
                    return this.firstName + " " + this.lastName
                },
                set(this: HydratedDocument<IUser>, value: string) {
                    const [firstName, lastName] = value.split(" ")
                    if (!firstName || !lastName) {
                        throw new Error("in-valid fullname");
                    }
                    this.set("firstName", firstName)
                    this.set("lastName", lastName)
                }
            }
        }
    }
)

userSchema.pre(["save", "updateOne", "deleteOne"], { document: true, query: false }, async function () {
    if (this.isNew || this.isModified()) {
        if (this.password) {
            this.password = await createHash(this.password)
        }
    }
})

userSchema.pre(["findOne", "find", "findOneAndDelete", "findOneAndUpdate"], async function () {
    let query = this.getQuery()
    query = {
        ...query,
        deleteAt: {
            $exists: false
        }
    }
    this.setQuery(query)
})
export const userModel = model<IUser>("User", userSchema)