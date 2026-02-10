import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum DrawerTransactionType {
  OPEN = 'open',
  SALE = 'sale',
  REFUND = 'refund',
  DEPOSIT = 'deposit',
  WITHDRAW = 'withdraw',
  CLOSE = 'close',
}

// Forward declaration for circular reference
@Entity('cash_drawer_sessions')
export class CashDrawerSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  openingBalance: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  closingBalance: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalSales: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalRefunds: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalDeposits: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalWithdrawals: number;

  @Column({ default: 'open' })
  status: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'openedById' })
  openedBy: User;

  @Column({ nullable: true })
  openedById: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'closedById' })
  closedBy: User;

  @Column({ nullable: true })
  closedById: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  startingAmount: number;

  @Column({ nullable: true })
  managerVerifiedById: string;

  @Column({ nullable: true })
  managerVerifiedAt: Date;

  @Column({ nullable: true })
  notes: string;

  @Column({ default: false })
  managerVerified: boolean;

  @CreateDateColumn()
  openedAt: Date;

  @Column({ nullable: true })
  closedAt: Date;
}

@Entity('cash_drawer_transactions')
export class CashDrawerTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({
    type: 'varchar',
    length: 20,
    default: DrawerTransactionType.SALE,
  })
  type: DrawerTransactionType;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ nullable: true })
  referenceId: string;

  @Column({ nullable: true })
  referenceType: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  userId: string;

  @ManyToOne(() => CashDrawerSession, (session) => session.id, { nullable: true })
  @JoinColumn({ name: 'sessionId' })
  session: CashDrawerSession;

  @Column({ nullable: true })
  sessionId: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  balanceAfter: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
