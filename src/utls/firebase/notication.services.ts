import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "fs";
import { resolve } from "node:path";
import { serviceAccountPath } from "../../config/config";

class NotificationService {
    private client: App
    constructor() {
        this.client = initializeApp({
            credential: cert(JSON.parse(readFileSync(resolve(serviceAccountPath), "utf8")))
        })
    }

    async sendNotification({
        token,
        notification
    }: {
        token: string,
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        return await getMessaging(this.client).send({
            token,
            notification
        })
    }
}

export const notificationService = new NotificationService()