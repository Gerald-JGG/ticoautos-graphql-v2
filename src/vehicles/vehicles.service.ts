import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Vehicle, VehicleDocument } from './vehicle.schema';
import { VehicleFiltersInput, PaginatedVehicles } from './vehicle.type';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectModel(Vehicle.name) private vehicleModel: Model<VehicleDocument>,
  ) {}

  async findAll(filters: VehicleFiltersInput): Promise<PaginatedVehicles> {
    const query: any = {};

    if (filters.search) query.$text = { $search: filters.search };
    if (filters.brand)  query.brand = { $regex: filters.brand, $options: 'i' };
    if (filters.model)  query.model = { $regex: filters.model, $options: 'i' };
    if (filters.minYear || filters.maxYear) {
      query.year = {};
      if (filters.minYear) query.year.$gte = filters.minYear;
      if (filters.maxYear) query.year.$lte = filters.maxYear;
    }
    if (filters.minPrice || filters.maxPrice) {
      query.price = {};
      if (filters.minPrice) query.price.$gte = filters.minPrice;
      if (filters.maxPrice) query.price.$lte = filters.maxPrice;
    }
    if (filters.status) query.status = filters.status;

    const page  = filters.page  || 1;
    const limit = filters.limit || 10;
    const skip  = (page - 1) * limit;

    const [vehicles, total] = await Promise.all([
      this.vehicleModel
        .find(query)
        .populate('owner', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.vehicleModel.countDocuments(query),
    ]);

    return {
      data: vehicles.map(this.mapVehicle),
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1,
    };
  }

  async findOne(id: string): Promise<any> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Vehicle not found');
    const vehicle = await this.vehicleModel
      .findById(id)
      .populate('owner', 'name email phone')
      .lean();
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    return this.mapVehicle(vehicle);
  }

  async findByOwner(ownerId: string): Promise<any[]> {
    const vehicles = await this.vehicleModel
      .find({ owner: new Types.ObjectId(ownerId) })
      .sort({ createdAt: -1 })
      .lean();
    return vehicles.map(this.mapVehicle);
  }

  private mapVehicle(v: any) {
    return {
      ...v,
      _id: v._id.toString(),
      owner: v.owner
        ? { ...v.owner, _id: v.owner._id?.toString() }
        : undefined,
    };
  }
}
