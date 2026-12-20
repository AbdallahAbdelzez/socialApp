import { schema } from './graphql/schema.gql';
import chalk from "chalk"
import express, { type NextFunction, type Request, type Response } from "express"
import userRouter, { routes as userRoutes } from "./modules/user/user.controller"
import { PORT } from "./config/config"
import { DBConnection } from "./DB/mongoose.connection"
import type { IError } from "./utls/error.handel"
import { rateLimit } from 'express-rate-limit'
import cors from "cors";
import postRouter, { routes as postRoutes } from "./modules/post/post.controller"
import commentRouter, { routes as commentRoutes } from "./modules/comment/comment.controller"
import { Server } from "socket.io"
import { createHandler } from "graphql-http/lib/use/express";
const app = express()

const limiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    limit: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes).
    message: "to many req",
    standardHeaders: 'draft-8', // draft-6: `RateLimit-*` headers; draft-7 & draft-8: combined `RateLimit` header
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers.
})
app.use(limiter)
app.use(cors({
    origin: "http://127.0.0.1:5500",
    methods: ["GET", "POST", "PATCH", "DELETE", "PUT"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json())
app.use(userRoutes.base, userRouter)
app.use(postRoutes.base, postRouter)
app.use(commentRoutes.base, commentRouter)
app.all("/graphql", createHandler({
    schema,
    context: (req) => {
        return { authorization: req.raw.headers.authorization }
    }
}))


DBConnection()
app.use((err: IError, req: Request, res: Response, next: NextFunction) => {
    res.status(err.statusCode | 500).json({
        msg: err.message,
        statusCode: err.statusCode
    })
})
const httpServer = app.listen(PORT, () => {
    console.log(chalk.green(`server is running on port ${PORT}`))
})

const io = new Server(httpServer, {
    cors: {
        origin: "*"
    }
})

io.on("connection", (socket) => {
    console.log({ id: socket.id })
})