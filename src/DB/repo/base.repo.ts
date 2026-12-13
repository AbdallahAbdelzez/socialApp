import type { Model, QueryFilter, QueryOptions, UpdateQuery, UpdateWithAggregationPipeline } from "mongoose";


export class BaseRepo<T> {
    constructor(protected readonly model: Model<T>) {

    }
    async find(filter: QueryFilter<T>, option?: QueryOptions<T>) {
        return await this.model.find(filter, "", option)
    }
    async findOne(filter: QueryFilter<T>,option?: QueryOptions<T>) {
        return this.model.findOne(filter, null, option)
    }
    async create(data: Partial<T>) {
        return await this.model.create(data);
    }
    async findOneAndUpdate(filter: QueryFilter<T>, update: UpdateQuery<T> | UpdateWithAggregationPipeline, options: QueryOptions<T> = { returnDocument: "after" }) {
        return await this.model.findOneAndUpdate(filter, update, options)
    }
    async updateMany(filter: QueryFilter<T>, update: UpdateQuery<T>) {
        return await this.model.updateMany(filter, update)
    }
    async countDocuments(filter: QueryFilter<T>) {
        return await this.model.countDocuments(filter)
    }

}