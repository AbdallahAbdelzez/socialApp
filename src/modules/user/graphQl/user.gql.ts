import { GraphQLBoolean, GraphQLList, GraphQLString } from "graphql"
import { fields } from "../../../graphql/types.gql"
import { userType } from "./user.types.gql"
import userResolvers from "./user.resolvers"




class UserGQL {
    query: fields = {
        profil: {
            type: userType,
            resolve: userResolvers.getProfile
        }
    }
    mutation: fields = {
        mute: {
            type: GraphQLBoolean,
            resolve: userResolvers.mute
        }
    }
}


export default new UserGQL()