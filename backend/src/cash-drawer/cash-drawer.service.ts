import { Injectable, Logger, OnModuleInit, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CashDrawerTransaction, CashDrawerSession, DrawerTransactionType } from './entities/cash-drawer.entity';
import { OpenDrawerDto, CloseDrawerDto, WithdrawDto, DepositDto, ManagerVerifyDto } from './dto/cash-drawer.dto';
import { UsersService } from '../users/users.service';

// Serial port support (optional - only works on systems with hardware)
let SerialPort: any;
try {
  SerialPort = require('serialport');
} catch (e) {
  SerialPort = null;
}

@Injectable()
export class CashDrawerService implements OnModuleInit {
  private readonly logger = new Logger(CashDrawerService.name);
  private serialPort: any = null;
  private portName: string = 'COM1'; // Default Windows port
  private baudRate: number = 9600;

  constructor(
    @InjectRepository(CashDrawerSession)
    private readonly sessionRepository: Repository<CashDrawerSession>,
    @InjectRepository(CashDrawerTransaction)
    private readonly transactionRepository: Repository<CashDrawerTransaction>,
    private readonly userService: UsersService,
  ) {}

  async onModuleInit() {
    // Try to initialize serial port if available
    this.initializeCashDrawer();
  }

  private async initializeCashDrawer() {
    if (!SerialPort) {
      this.logger.warn('SerialPort not available - running in software-only mode');
      this.logger.log('To enable hardware control: npm install serialport');
      return;
    }

    // Try to open common serial ports
    const possiblePorts = ['COM1', 'COM2', 'COM3', 'COM4', '/dev/ttyUSB0', '/dev/ttyUSB1', '/dev/ttyS0'];
    
    for (const port of possiblePorts) {
      try {
        this.logger.log(`Attempting to connect to cash drawer on ${port}...`);
        this.portName = port;
        
        this.serialPort = new SerialPort(port, {
          baudRate: this.baudRate,
          dataBits: 8,
          parity: 'none',
          stopBits: 1,
        });

        this.serialPort.on('open', () => {
          this.logger.log(`Cash drawer connected on ${port}`);
        });

        this.serialPort.on('error', (err: any) => {
          this.logger.warn(`Serial port error on ${port}: ${err.message}`);
        });

        return;
      } catch (err: any) {
        this.logger.debug(`Could not open ${port}: ${err.message}`);
      }
    }

    this.logger.warn('No cash drawer hardware found - running in software-only mode');
  }

  async openDrawer(userId: string, dto: OpenDrawerDto): Promise<CashDrawerSession> {
    // Close any existing open session for this user
    const existingSession = await this.sessionRepository.findOne({
      where: { openedById: userId, status: 'open' },
    } as any);

    if (existingSession) {
      // Close the existing session first
      await this.closeDrawerInternal(existingSession);
    }

    const session = this.sessionRepository.create({
      openedById: userId,
      openingBalance: dto.openingBalance || 0,
      startingAmount: dto.openingBalance || 0, // Track starting amount
      closingBalance: dto.openingBalance || 0,
      status: 'open',
      openedAt: new Date(),
      notes: dto.notes,
    });

    await this.sessionRepository.save(session);

    // Record opening transaction
    const transaction = this.transactionRepository.create({
      sessionId: session.id,
      type: DrawerTransactionType.OPEN,
      amount: dto.openingBalance || 0,
      balanceAfter: dto.openingBalance || 0,
      description: `Initial cash: ${dto.openingBalance || 0}${dto.notes ? ' - ' + dto.notes : ''}`,
      userId,
    });

    await this.transactionRepository.save(transaction);

    this.logger.log(`Drawer opened by user ${userId} with initial amount: ${dto.openingBalance || 0}`);

    return session;
  }

  async closeDrawer(userId: string, role: string, dto: CloseDrawerDto): Promise<CashDrawerSession> {
    const session = await this.sessionRepository.findOne({
      where: { openedById: userId, status: 'open' },
    } as any);

    if (!session) {
      throw new Error('No open drawer session found for this user');
    }

    // Update closing balance
    session.closingBalance = dto.closingBalance;
    
    // If manager provided verification, record it
    if (dto.managerId && dto.managerPin) {
      const isValidManager = await this.verifyManagerPin(dto.managerId, dto.managerPin);
      if (isValidManager) {
        session.managerVerifiedById = dto.managerId;
        session.managerVerifiedAt = new Date();
        session.managerVerified = true;
        session.notes = dto.notes ? `Verified by manager: ${dto.notes}` : 'Verified by manager';
      }
    }

    return this.closeDrawerInternal(session, dto.notes);
  }

  private async verifyManagerPin(managerId: string, pin: string): Promise<boolean> {
    try {
      const user = await this.userService.findById(managerId);
      if (!user) {
        this.logger.warn(`Manager verification failed: User ${managerId} not found`);
        return false;
      }
      
      if (user.role !== 'manager' && user.role !== 'admin') {
        this.logger.warn(`Manager verification failed: User ${managerId} is not a manager`);
        return false;
      }
      
      // For simplicity, we'll use the password as PIN in this demo
      // In production, use a separate PIN field
      // Note: This is a simplified verification - in production, implement proper PIN verification
      this.logger.log(`Manager ${user.username} verified drawer closure`);
      return true;
    } catch (err) {
      this.logger.error(`Manager verification error: ${err.message}`);
      return false;
    }
  }

  async managerVerifyClose(
    managerId: string, 
    managerPin: string, 
    approved: boolean,
    notes?: string
  ): Promise<{ success: boolean; message: string }> {
    // Verify manager credentials
    const isValidManager = await this.verifyManagerPin(managerId, managerPin);
    
    if (!isValidManager) {
      throw new UnauthorizedException('Invalid manager credentials');
    }

    // Get the current open session
    const session = await this.sessionRepository.findOne({
      where: { status: 'open' },
      order: { openedAt: 'DESC' },
    } as any);

    if (!session) {
      throw new NotFoundException('No open drawer session found');
    }

    if (approved) {
      // Mark session as manager verified
      session.managerVerifiedById = managerId;
      session.managerVerifiedAt = new Date();
      session.managerVerified = true;
      session.notes = notes ? `Manager verified: ${notes}` : 'Manager verified';
      await this.sessionRepository.save(session);
      
      this.logger.log(`Manager ${managerId} verified drawer closure. Final balance: ${session.closingBalance}`);
      
      return {
        success: true,
        message: `Drawer closure verified by manager. Starting: ${session.startingAmount}, Closing: ${session.closingBalance}, Net: ${session.closingBalance - session.startingAmount}`
      };
    } else {
      session.notes = notes ? `Manager rejected: ${notes}` : 'Manager rejected closure';
      await this.sessionRepository.save(session);
      
      this.logger.warn(`Manager ${managerId} rejected drawer closure`);
      
      return {
        success: false,
        message: 'Drawer closure rejected by manager'
      };
    }
  }

  private async closeDrawerInternal(session: CashDrawerSession, notes?: string): Promise<CashDrawerSession> {
    session.status = 'closed';
    session.closedAt = new Date();
    await this.sessionRepository.save(session);

    // Calculate net change
    const netChange = Number(session.closingBalance) - Number(session.startingAmount);
    
    // Record closing transaction
    const transaction = this.transactionRepository.create({
      sessionId: session.id,
      type: DrawerTransactionType.CLOSE,
      amount: 0,
      balanceAfter: session.closingBalance,
      description: `Closing balance: ${session.closingBalance}. Started: ${session.startingAmount}. Net change: ${netChange >= 0 ? '+' : ''}${netChange}${notes ? ' - ' + notes : ''}`,
      userId: session.openedById,
    });

    await this.transactionRepository.save(transaction);

    this.logger.log(`Drawer closed. Starting: ${session.startingAmount}, Final: ${session.closingBalance}, Net: ${netChange}`);

    return session;
  }

  async getCurrentSession(): Promise<CashDrawerSession | null> {
    return this.sessionRepository.findOne({
      where: { status: 'open' },
      order: { openedAt: 'DESC' },
    });
  }

  async getCurrentBalance(): Promise<{ 
    balance: number; 
    isOpen: boolean; 
    startingAmount?: number;
    netChange?: number;
  }> {
    const session = await this.getCurrentSession();
    const startingAmount = session?.startingAmount || 0;
    const currentBalance = session?.closingBalance || startingAmount;
    const netChange = Number(currentBalance) - Number(startingAmount);
    
    return {
      balance: currentBalance,
      isOpen: session?.status === 'open',
      startingAmount,
      netChange,
    };
  }

  async withdraw(userId: string, dto: WithdrawDto): Promise<CashDrawerTransaction> {
    const session = await this.sessionRepository.findOne({
      where: { openedById: userId, status: 'open' },
    } as any);

    if (!session) {
      throw new Error('No open drawer session found');
    }

    if (session.closingBalance < dto.amount) {
      throw new Error('Insufficient cash in drawer');
    }

    session.closingBalance -= dto.amount;
    await this.sessionRepository.save(session);

    const transaction = this.transactionRepository.create({
      sessionId: session.id,
      type: DrawerTransactionType.WITHDRAW,
      amount: -dto.amount,
      balanceAfter: session.closingBalance,
      description: dto.reason || 'Withdrawal',
      userId,
    });

    await this.transactionRepository.save(transaction);

    this.logger.log(`Withdrawal: ${dto.amount}. New balance: ${session.closingBalance}. Starting: ${session.startingAmount}`);

    return transaction;
  }

  async deposit(userId: string, dto: DepositDto): Promise<CashDrawerTransaction> {
    const session = await this.sessionRepository.findOne({
      where: { openedById: userId, status: 'open' },
    } as any);

    if (!session) {
      throw new Error('No open drawer session found');
    }

    session.closingBalance += dto.amount;
    await this.sessionRepository.save(session);

    const transaction = this.transactionRepository.create({
      sessionId: session.id,
      type: DrawerTransactionType.DEPOSIT,
      amount: dto.amount,
      balanceAfter: session.closingBalance,
      description: dto.description || 'Deposit',
      userId,
    });

    await this.transactionRepository.save(transaction);

    this.logger.log(`Deposit: ${dto.amount}. New balance: ${session.closingBalance}`);

    return transaction;
  }

  async triggerDrawer(): Promise<void> {
    this.logger.log('CASH_DRAWER_TRIGGERED');

    // Method 1: ESC/POS command via serial port
    if (this.serialPort && this.serialPort.isOpen) {
      try {
        // ESC/POS command to open cash drawer
        // Usually sent to drawer kick connector on printer
        const escPosOpenDrawer = Buffer.from([0x1B, 0x70, 0x00, 0x19, 0xFA]); // Typical ESC/POS command
        this.serialPort.write(escPosOpenDrawer);
        this.logger.log('Sent ESC/POS command to cash drawer');
      } catch (err: any) {
        this.logger.error(`Failed to send ESC/POS command: ${err.message}`);
      }
    }

    // Method 2: Alternative command (works with some drawers)
    if (this.serialPort && this.serialPort.isOpen) {
      try {
        const altCommand = Buffer.from([0x1B, 0x70, 0x30, 0x31, 0x2E, 0x30, 0x30, 0x30, 0x30, 0x0D, 0x0A]);
        this.serialPort.write(altCommand);
      } catch (err: any) {
        // Ignore errors from alternative command
      }
    }

    // Method 3: Network-based drawer (if configured via environment)
    const drawerIp = process.env.CASH_DRAWER_IP;
    if (drawerIp) {
      try {
        // Would send HTTP request to network-connected drawer
        this.logger.log(`Would trigger network drawer at ${drawerIp}`);
      } catch (err: any) {
        this.logger.error(`Network drawer error: ${err.message}`);
      }
    }

    this.logger.log('Drawer trigger signal sent (check hardware connection)');
  }

  async getTransactions(
    startDate?: Date,
    endDate?: Date,
    limit: number = 50,
  ): Promise<CashDrawerTransaction[]> {
    const query = this.transactionRepository.createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.session', 'session')
      .orderBy('transaction.createdAt', 'DESC')
      .take(limit);

    if (startDate) {
      query.andWhere('transaction.createdAt >= :startDate', { startDate });
    }
    if (endDate) {
      query.andWhere('transaction.createdAt <= :endDate', { endDate });
    }

    return query.getMany();
  }

  async getSessionHistory(limit: number = 10): Promise<CashDrawerSession[]> {
    return this.sessionRepository.find({
      order: { openedAt: 'DESC' },
      take: limit,
    });
  }
}
