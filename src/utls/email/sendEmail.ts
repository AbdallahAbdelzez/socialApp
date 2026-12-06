import nodemailer from "nodemailer";
import { EMAI_PASS, EMAI_USER } from "../../config/config";


export const sendEmail = async ({ to, subject, html }:{ to:string, subject:string, html:string}) => {
    const transporter = nodemailer.createTransport({
        auth: {
            user: EMAI_USER,
            pass: EMAI_PASS
        },
        service: "gmail"
    })

    const info = await transporter.sendMail({
        from: "sarah app <saraha@gmail.com>",
        to,
        subject,
        html
    })
    // console.log(info.accepted)
}