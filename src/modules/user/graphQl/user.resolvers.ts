import { graphQLAuth } from "../../../middlleware/auth.middleware"
import { graphQLValidation } from "../../../middlleware/validation.middleWare"
import { welcomSchema } from "../user.validation"

let users = [
    {
        name: "ahmed",
        age: 35,
        password: "hkdgaug"
    }
]

class UserGQLResolvers {
    async getProfile(_: any, __: any, ctx: any) {
        const { user } = await graphQLAuth(ctx.authorization)
        return user
    }
    mute() {
        return true
    }
}


export default new UserGQLResolvers()