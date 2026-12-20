
import { GraphQLObjectType } from "graphql"
import { GraphQLSchema } from "graphql"
import userGql from "../modules/user/graphQl/user.gql"


export const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "Query",
        fields: {
            ...userGql.query
        }
    }),
    mutation: new GraphQLObjectType({
        name: "mutation",
        fields: {
            ...userGql.mutation
        }
    })
})