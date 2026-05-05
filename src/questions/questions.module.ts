import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GqlAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthModule } from '../auth/auth.module';

// ── Mongoose Schemas ──────────────────────────────────────────────────────────
@Schema({ timestamps: true })
export class Question {
  @Prop({ required: true }) content!: string;
  @Prop({ type: Types.ObjectId, ref: 'Vehicle', required: true }) vehicle!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) askedBy!: Types.ObjectId;
}
export type QuestionDocument = Question & Document;
export const QuestionSchema = SchemaFactory.createForClass(Question);

@Schema({ timestamps: true })
export class Answer {
  @Prop({ required: true }) content!: string;
  @Prop({ type: Types.ObjectId, ref: 'Question', required: true, unique: true }) question!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) answeredBy!: Types.ObjectId;
}
export type AnswerDocument = Answer & Document;
export const AnswerSchema = SchemaFactory.createForClass(Answer);

// ── GraphQL Types ─────────────────────────────────────────────────────────────
@ObjectType()
class QuestionUser {
  @Field(() => ID) _id: string;
  @Field() name: string;
  @Field() email: string;
}

@ObjectType()
class QuestionVehicle {
  @Field(() => ID) _id: string;
  @Field() brand: string;
  @Field() model: string;
  @Field(() => Number) year: number;
}

@ObjectType()
class AnswerType {
  @Field(() => ID) _id: string;
  @Field() content: string;
  @Field(() => QuestionUser, { nullable: true }) answeredBy?: QuestionUser;
  @Field() createdAt: Date;
}

@ObjectType()
export class QuestionType {
  @Field(() => ID) _id: string;
  @Field() content: string;
  @Field(() => QuestionVehicle, { nullable: true }) vehicle?: QuestionVehicle;
  @Field(() => QuestionUser, { nullable: true }) askedBy?: QuestionUser;
  @Field(() => AnswerType, { nullable: true }) answer?: AnswerType;
  @Field() createdAt: Date;
}

// ── Service ───────────────────────────────────────────────────────────────────
@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(Question.name) private questionModel: Model<QuestionDocument>,
    @InjectModel(Answer.name) private answerModel: Model<AnswerDocument>,
  ) {}

  async findByVehicle(vehicleId: string): Promise<QuestionType[]> {
    if (!Types.ObjectId.isValid(vehicleId)) throw new NotFoundException('Vehicle not found');
    return this.questionModel.aggregate([
      { $match: { vehicle: new Types.ObjectId(vehicleId) } },
      { $lookup: { from: 'answers', localField: '_id', foreignField: 'question', as: 'answerArr' } },
      { $addFields: { answer: { $arrayElemAt: ['$answerArr', 0] } } },
      { $lookup: { from: 'users', localField: 'askedBy', foreignField: '_id', as: 'askedByArr' } },
      { $addFields: { askedBy: { $arrayElemAt: ['$askedByArr', 0] } } },
      { $lookup: { from: 'users', localField: 'answer.answeredBy', foreignField: '_id', as: 'answeredByArr' } },
      { $addFields: { 'answer.answeredBy': { $arrayElemAt: ['$answeredByArr', 0] } } },
      { $lookup: { from: 'vehicles', localField: 'vehicle', foreignField: '_id', as: 'vehicleArr' } },
      { $addFields: { vehicle: { $arrayElemAt: ['$vehicleArr', 0] } } },
      {
        $project: {
          content: 1, createdAt: 1,
          'askedBy._id': 1, 'askedBy.name': 1, 'askedBy.email': 1,
          'vehicle._id': 1, 'vehicle.brand': 1, 'vehicle.model': 1, 'vehicle.year': 1,
          answer: {
            $cond: {
              if: { $gt: [{ $size: '$answerArr' }, 0] },
              then: {
                _id: '$answer._id', content: '$answer.content', createdAt: '$answer.createdAt',
                answeredBy: { _id: '$answer.answeredBy._id', name: '$answer.answeredBy.name', email: '$answer.answeredBy.email' },
              },
              else: '$$REMOVE',
            },
          },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);
  }

  async findMyQuestions(userId: string): Promise<QuestionType[]> {
    return this.questionModel.aggregate([
      { $match: { askedBy: new Types.ObjectId(userId) } },
      { $lookup: { from: 'answers', localField: '_id', foreignField: 'question', as: 'answerArr' } },
      { $addFields: { answer: { $arrayElemAt: ['$answerArr', 0] } } },
      { $lookup: { from: 'vehicles', localField: 'vehicle', foreignField: '_id', as: 'vehicleArr' } },
      { $addFields: { vehicle: { $arrayElemAt: ['$vehicleArr', 0] } } },
      {
        $project: {
          content: 1, createdAt: 1,
          'vehicle._id': 1, 'vehicle.brand': 1, 'vehicle.model': 1, 'vehicle.year': 1,
          answer: {
            $cond: {
              if: { $gt: [{ $size: '$answerArr' }, 0] },
              then: { _id: '$answer._id', content: '$answer.content', createdAt: '$answer.createdAt' },
              else: '$$REMOVE',
            },
          },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);
  }

  async findInbox(userId: string): Promise<QuestionType[]> {
    const vehicleModel = this.questionModel.db.model('Vehicle');
    const vehicles = await vehicleModel.find({ owner: new Types.ObjectId(userId) }).lean();
    const vehicleIds = vehicles.map((v: any) => v._id);

    return this.questionModel.aggregate([
      { $match: { vehicle: { $in: vehicleIds } } },
      { $lookup: { from: 'answers', localField: '_id', foreignField: 'question', as: 'answerArr' } },
      { $addFields: { answer: { $arrayElemAt: ['$answerArr', 0] } } },
      { $lookup: { from: 'users', localField: 'askedBy', foreignField: '_id', as: 'askedByArr' } },
      { $addFields: { askedBy: { $arrayElemAt: ['$askedByArr', 0] } } },
      { $lookup: { from: 'vehicles', localField: 'vehicle', foreignField: '_id', as: 'vehicleArr' } },
      { $addFields: { vehicle: { $arrayElemAt: ['$vehicleArr', 0] } } },
      {
        $project: {
          content: 1, createdAt: 1,
          'askedBy._id': 1, 'askedBy.name': 1, 'askedBy.email': 1,
          'vehicle._id': 1, 'vehicle.brand': 1, 'vehicle.model': 1, 'vehicle.year': 1,
          answer: {
            $cond: {
              if: { $gt: [{ $size: '$answerArr' }, 0] },
              then: { _id: '$answer._id', content: '$answer.content', createdAt: '$answer.createdAt' },
              else: '$$REMOVE',
            },
          },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);
  }
}

// ── Resolver ──────────────────────────────────────────────────────────────────
@Resolver(() => QuestionType)
export class QuestionsResolver {
  constructor(private questionsService: QuestionsService) {}

  /**
   * Preguntas de un vehículo (público)
   *
   * query {
   *   questionsByVehicle(vehicleId: "...") {
   *     _id content createdAt
   *     askedBy { name }
   *     answer { content answeredBy { name } }
   *   }
   * }
   */
  @Query(() => [QuestionType], { description: 'Preguntas de un vehículo específico' })
  async questionsByVehicle(
    @Args('vehicleId', { type: () => ID }) vehicleId: string,
  ): Promise<QuestionType[]> {
    return this.questionsService.findByVehicle(vehicleId);
  }

  /**
   * Mis preguntas como comprador (requiere JWT)
   *
   * query {
   *   myQuestions { _id content vehicle { brand model } answer { content } }
   * }
   */
  @UseGuards(GqlAuthGuard)
  @Query(() => [QuestionType], { description: 'Preguntas hechas por el usuario autenticado' })
  async myQuestions(
    @CurrentUser() user: { userId: string },
  ): Promise<QuestionType[]> {
    return this.questionsService.findMyQuestions(user.userId);
  }

  /**
   * Inbox del vendedor (requiere JWT)
   *
   * query {
   *   inbox { _id content askedBy { name } vehicle { brand model } answer { content } }
   * }
   */
  @UseGuards(GqlAuthGuard)
  @Query(() => [QuestionType], { description: 'Preguntas recibidas en los vehículos del usuario autenticado' })
  async inbox(
    @CurrentUser() user: { userId: string },
  ): Promise<QuestionType[]> {
    return this.questionsService.findInbox(user.userId);
  }
}

// ── Module ────────────────────────────────────────────────────────────────────
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Question.name, schema: QuestionSchema },
      { name: Answer.name, schema: AnswerSchema },
    ]),
    AuthModule,
  ],
  providers: [QuestionsResolver, QuestionsService],
})
export class QuestionsModule {}
