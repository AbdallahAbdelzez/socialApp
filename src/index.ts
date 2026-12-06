import chalk from "chalk"
import express, { type NextFunction, type Request, type Response } from "express"
import userRouter, { routes as userRoutes } from "./modules/user/user.controller"
import { PORT } from "./config/config"
import { DBConnection } from "./DB/mongoose.connection"
import type { IError } from "./utls/error.handel"

const app = express()
app.use(express.json())
app.use(userRoutes.base, userRouter)

DBConnection()

app.use((err:IError,req:Request,res:Response,next:NextFunction)=>{
    res.status(err.statusCode|500).json({
       msg: err.message,
       statusCode: err.statusCode 
    })
})
app.listen(PORT, () => {
    console.log(chalk.green(`server is running on port ${PORT}`))
})