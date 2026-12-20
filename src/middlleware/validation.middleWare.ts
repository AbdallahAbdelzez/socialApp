import type { NextFunction, Request, Response } from "express"
import type { ZodType } from "zod"
import { ValidationException } from "../utls/error.handel"
import { GraphQLError } from "graphql";
type ReqKey = "body" | "params" | "query" | "headers"
type SchemaType = Partial<Record<ReqKey, ZodType>> //Record<K, V> بيعمل object مفاتيحه من K وقيمه من نوع V. يعني تقريباً:





export const validation = (schema: SchemaType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const validationErrors: object[] = []

        for (const key of Object.keys(schema) as ReqKey[]) {
            const result = schema[key]!.safeParse(req[key])
            if (!result.success) {
                validationErrors.push({ [key]: result.error.issues })
            }
        }

        if (validationErrors.length) {
            throw new ValidationException(validationErrors)

        }

        next()
    }
}
export const graphQLValidation = async (schema: ZodType, args: Object) => {
    const result = await schema!.safeParseAsync(args ?? {})
    if (!result.success) {
        throw new GraphQLError("validation error", {
            extensions: {
                status: 400,
                validationError: result.error.issues
            }
        })
    }
}





// /*
//  * ليه for...of مش map؟
//  *   map بترجّع مصفوفة جديدة، وإحنا مش محتاجين نتيجة، بس بننفّذ فحص لكل عنصر.
//  *   for...of أوضح، وبتسمح بـ break/return/await.
//  *
//  * ليه import type؟
//  *   Request/Response/NextFunction أنواع فقط (types)، بتتمسح وقت الـ compile.
//  *   وبيمنع خطأ لو verbatimModuleSyntax / isolatedModules مفعّلين.
//  *
//  * Partial<Record<ReqKey, ZodType>>:
//  *   ReqKey          -> المفاتيح المسموحة: body | params | query | headers
//  *   Record<K, V>    -> object مفاتيحه K وقيمه V (كلها إجبارية)
//  *   Partial<...>    -> يخلّي كل المفاتيح اختيارية

// !
// ! (Non-null Assertion): بتقول لـ TypeScript "القيمة دي مش undefined" بدون فحص وقت التشغيل.
// محتاجينها لأن Partial بيخلّي schema[key] نوعه ZodType | undefined،
// وإحنا متأكدين إنها موجودة لأن المفتاح جاي من Object.keys(schema).