import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true }) name!: string;
  @Prop({ required: true, unique: true, lowercase: true }) email!: string;
  @Prop({ default: null }) phone!: string;
  @Prop({ default: null }) cedula!: string;
  @Prop({ default: null }) googleId!: string;
  @Prop({ default: 'pending' }) status!: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
