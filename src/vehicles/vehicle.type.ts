import { ObjectType, Field, ID, Int, Float, InputType, registerEnumType } from '@nestjs/graphql';

export enum VehicleStatusGql {
  AVAILABLE = 'available',
  SOLD = 'sold',
}

registerEnumType(VehicleStatusGql, {
  name: 'VehicleStatus',
  description: 'Estado del vehículo',
});

@ObjectType()
export class VehicleOwner {
  @Field(() => ID) _id: string;
  @Field() name: string;
  @Field() email: string;
  @Field({ nullable: true }) phone?: string;
}

@ObjectType()
export class VehicleType {
  @Field(() => ID) _id: string;
  @Field() brand: string;
  @Field() model: string;
  @Field(() => Int) year: number;
  @Field(() => Float) price: number;
  @Field() description: string;
  @Field(() => VehicleStatusGql) status: VehicleStatusGql;
  @Field(() => Int, { nullable: true }) mileage?: number;
  @Field({ nullable: true }) color?: string;
  @Field({ nullable: true }) transmission?: string;
  @Field({ nullable: true }) fuel?: string;
  @Field(() => [String]) images: string[];
  @Field(() => VehicleOwner, { nullable: true }) owner?: VehicleOwner;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

@ObjectType()
export class PaginatedVehicles {
  @Field(() => [VehicleType]) data: VehicleType[];
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) totalPages: number;
  @Field() hasNextPage: boolean;
  @Field() hasPrevPage: boolean;
}

@InputType()
export class VehicleFiltersInput {
  @Field({ nullable: true }) brand?: string;
  @Field({ nullable: true }) model?: string;
  @Field(() => Int, { nullable: true }) minYear?: number;
  @Field(() => Int, { nullable: true }) maxYear?: number;
  @Field(() => Float, { nullable: true }) minPrice?: number;
  @Field(() => Float, { nullable: true }) maxPrice?: number;
  @Field(() => VehicleStatusGql, { nullable: true }) status?: VehicleStatusGql;
  @Field({ nullable: true }) search?: string;
  @Field(() => Int, { nullable: true, defaultValue: 1 }) page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 10 }) limit?: number;
}
