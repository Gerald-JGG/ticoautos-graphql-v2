import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema, UserDocument } from './user.schema';
import { GqlAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthModule } from '../auth/auth.module';

// ── GraphQL Type ──────────────────────────────────────────────────────────────
@ObjectType()
export class UserType {
  @Field(() => ID) _id: string;
  @Field() name: string;
  @Field() email: string;
  @Field({ nullable: true }) phone?: string;
  @Field({ nullable: true }) cedula?: string;
  @Field() status: string;
  @Field() createdAt: Date;
}

// ── Service ───────────────────────────────────────────────────────────────────
@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async findById(id: string): Promise<any> {
    const user = await this.userModel.findById(id).lean();
    if (!user) throw new NotFoundException('User not found');
    return { ...user, _id: user._id.toString() };
  }

  async findAll(): Promise<any[]> {
    const users = await this.userModel.find().lean();
    return users.map((u) => ({ ...u, _id: u._id.toString() }));
  }
}

// ── Resolver ──────────────────────────────────────────────────────────────────
@Resolver(() => UserType)
export class UsersResolver {
  constructor(private usersService: UsersService) {}

  /**
   * Perfil del usuario autenticado (requiere JWT)
   *
   * query {
   *   me { _id name email phone status }
   * }
   */
  @UseGuards(GqlAuthGuard)
  @Query(() => UserType, { description: 'Perfil del usuario autenticado' })
  async me(@CurrentUser() user: { userId: string }): Promise<UserType> {
    return this.usersService.findById(user.userId);
  }

  /**
   * Obtener usuario por ID (requiere JWT)
   *
   * query {
   *   user(id: "...") { _id name email }
   * }
   */
  @UseGuards(GqlAuthGuard)
  @Query(() => UserType, { description: 'Obtener un usuario por ID' })
  async user(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<UserType> {
    return this.usersService.findById(id);
  }
}

// ── Module ────────────────────────────────────────────────────────────────────
@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    AuthModule,
  ],
  providers: [UsersResolver, UsersService],
})
export class UsersModule {}
