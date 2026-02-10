import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { SaleItem } from './sale-item.entity';
import { Counter } from '../../counter/entities/counter.entity';

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  JAZZCASH = 'jazzcash',
  EASYPAISA = 'easypaisa',
  MIXED = 'mixed',
}

export enum SaleStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum SyncStatus {
  SYNCED = 'synced',
  PENDING = 'pending',
  CONFLICT = 'conflict',
}

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 50 })
  invoiceNumber: string;

  @Column({ type: 'uuid', nullable: true })
  counterId: string;

  @Column({ type: 'uuid' })
  createdById: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  discountAmount: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  discountPercent: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  totalAmount: number;

  @Column({ length: 20, default: 'PKR' })
  currency: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'cash',
  })
  paymentMethod: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'completed',
  })
  status: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'pending',
  })
  syncStatus: string;

  @Column({ nullable: true })
  idempotencyKey: string;

  @Column({ nullable: true })
  offlineId: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  customerName: string;

  @Column({ nullable: true })
  customerPhone: string;

  @Column({ type: 'json', nullable: true })
  paymentDetails: Record<string, any>;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'datetime', nullable: true })
  syncedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.sales)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @ManyToOne(() => Counter, { nullable: true })
  @JoinColumn({ name: 'counterId' })
  counter: Counter;

  @OneToMany(() => SaleItem, (item) => item.sale, { cascade: true })
  items: SaleItem[];
}
