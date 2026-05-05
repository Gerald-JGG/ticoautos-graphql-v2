import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type VehicleDocument = Vehicle & Document;

export enum VehicleStatus {
  AVAILABLE = 'available',
  SOLD = 'sold',
}

@Schema({ timestamps: true })
export class Vehicle {
  @Prop({ required: true }) brand!: string;
  @Prop({ required: true }) model!: string;
  @Prop({ required: true }) year!: number;
  @Prop({ required: true }) price!: number;
  @Prop({ required: true }) description!: string;
  @Prop({ type: String, enum: VehicleStatus, default: VehicleStatus.AVAILABLE })
  status!: VehicleStatus;
  @Prop({ default: 0 }) mileage!: number;
  @Prop() color!: string;
  @Prop() transmission!: string;
  @Prop() fuel!: string;
  @Prop({ type: [String], default: [] }) images!: string[];
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) owner!: Types.ObjectId;
}

export const VehicleSchema = SchemaFactory.createForClass(Vehicle);
VehicleSchema.index({ brand: 'text', model: 'text', description: 'text' });
