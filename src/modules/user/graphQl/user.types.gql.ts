import { GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLObjectType, GraphQLString } from "graphql"
import { GenderEnum } from "../user.types"

export const userType = new GraphQLObjectType({
    name: "User",
    fields: {
        _id: { type: GraphQLID },
        firstName: { type: GraphQLString },
        lastName: { type: GraphQLString },
        email: { type: GraphQLString },
        age: { type: GraphQLInt },
        gender: {
            type: new GraphQLEnumType({
                values: {
                    [GenderEnum.male]: {
                        value: GenderEnum.male
                    },
                    [GenderEnum.female]: {
                        value: GenderEnum.female
                    }
                },
                name: "Gender"
            })
        }
    }
})