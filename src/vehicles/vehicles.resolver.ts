import { Resolver, Query, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import {
  VehicleType,
  PaginatedVehicles,
  VehicleFiltersInput,
} from './vehicle.type';
import { GqlAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Resolver(() => VehicleType)
export class VehiclesResolver {
  constructor(private vehiclesService: VehiclesService) {}

  /**
   * Listar vehículos con filtros y paginación (público)
   *
   * query {
   *   vehicles(filters: { brand: "Toyota", minPrice: 5000, page: 1 }) {
   *     total
   *     data { _id brand model year price status owner { name email } }
   *   }
   * }
   */
  @Query(() => PaginatedVehicles, {
    description: 'Listar vehículos con filtros opcionales y paginación',
  })
  async vehicles(
    @Args('filters', { type: () => VehicleFiltersInput, nullable: true })
    filters?: VehicleFiltersInput,
  ): Promise<PaginatedVehicles> {
    return this.vehiclesService.findAll(filters || {});
  }

  /**
   * Obtener un vehículo por ID (público)
   *
   * query {
   *   vehicle(id: "...") { _id brand model year price description owner { name phone } }
   * }
   */
  @Query(() => VehicleType, {
    description: 'Obtener detalle de un vehículo por su ID',
  })
  async vehicle(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<VehicleType> {
    return this.vehiclesService.findOne(id);
  }

  /**
   * Mis vehículos — requiere autenticación (mismo JWT que el REST)
   *
   * query {
   *   myVehicles { _id brand model year price status }
   * }
   */
  @UseGuards(GqlAuthGuard)
  @Query(() => [VehicleType], {
    description: 'Vehículos del usuario autenticado (requiere JWT)',
  })
  async myVehicles(
    @CurrentUser() user: { userId: string },
  ): Promise<VehicleType[]> {
    return this.vehiclesService.findByOwner(user.userId);
  }
}
