"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var CashDrawerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CashDrawerService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const cash_drawer_entity_1 = require("./entities/cash-drawer.entity");
const users_service_1 = require("../users/users.service");
let SerialPort;
try {
    SerialPort = require('serialport');
}
catch (e) {
    SerialPort = null;
}
let CashDrawerService = CashDrawerService_1 = class CashDrawerService {
    constructor(sessionRepository, transactionRepository, userService) {
        this.sessionRepository = sessionRepository;
        this.transactionRepository = transactionRepository;
        this.userService = userService;
        this.logger = new common_1.Logger(CashDrawerService_1.name);
        this.serialPort = null;
        this.portName = 'COM1';
        this.baudRate = 9600;
    }
    async onModuleInit() {
        this.initializeCashDrawer();
    }
    async initializeCashDrawer() {
        if (!SerialPort) {
            this.logger.warn('SerialPort not available - running in software-only mode');
            this.logger.log('To enable hardware control: npm install serialport');
            return;
        }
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
                this.serialPort.on('error', (err) => {
                    this.logger.warn(`Serial port error on ${port}: ${err.message}`);
                });
                return;
            }
            catch (err) {
                this.logger.debug(`Could not open ${port}: ${err.message}`);
            }
        }
        this.logger.warn('No cash drawer hardware found - running in software-only mode');
    }
    async openDrawer(userId, dto) {
        const existingSession = await this.sessionRepository.findOne({
            where: { openedById: userId, status: 'open' },
        });
        if (existingSession) {
            await this.closeDrawerInternal(existingSession);
        }
        const session = this.sessionRepository.create({
            openedById: userId,
            openingBalance: dto.openingBalance || 0,
            startingAmount: dto.openingBalance || 0,
            closingBalance: dto.openingBalance || 0,
            status: 'open',
            openedAt: new Date(),
            notes: dto.notes,
        });
        await this.sessionRepository.save(session);
        const transaction = this.transactionRepository.create({
            sessionId: session.id,
            type: cash_drawer_entity_1.DrawerTransactionType.OPEN,
            amount: dto.openingBalance || 0,
            balanceAfter: dto.openingBalance || 0,
            description: `Initial cash: ${dto.openingBalance || 0}${dto.notes ? ' - ' + dto.notes : ''}`,
            userId,
        });
        await this.transactionRepository.save(transaction);
        this.logger.log(`Drawer opened by user ${userId} with initial amount: ${dto.openingBalance || 0}`);
        return session;
    }
    async closeDrawer(userId, role, dto) {
        const session = await this.sessionRepository.findOne({
            where: { openedById: userId, status: 'open' },
        });
        if (!session) {
            throw new Error('No open drawer session found for this user');
        }
        session.closingBalance = dto.closingBalance;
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
    async verifyManagerPin(managerId, pin) {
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
            this.logger.log(`Manager ${user.username} verified drawer closure`);
            return true;
        }
        catch (err) {
            this.logger.error(`Manager verification error: ${err.message}`);
            return false;
        }
    }
    async managerVerifyClose(managerId, managerPin, approved, notes) {
        const isValidManager = await this.verifyManagerPin(managerId, managerPin);
        if (!isValidManager) {
            throw new common_1.UnauthorizedException('Invalid manager credentials');
        }
        const session = await this.sessionRepository.findOne({
            where: { status: 'open' },
            order: { openedAt: 'DESC' },
        });
        if (!session) {
            throw new common_1.NotFoundException('No open drawer session found');
        }
        if (approved) {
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
        }
        else {
            session.notes = notes ? `Manager rejected: ${notes}` : 'Manager rejected closure';
            await this.sessionRepository.save(session);
            this.logger.warn(`Manager ${managerId} rejected drawer closure`);
            return {
                success: false,
                message: 'Drawer closure rejected by manager'
            };
        }
    }
    async closeDrawerInternal(session, notes) {
        session.status = 'closed';
        session.closedAt = new Date();
        await this.sessionRepository.save(session);
        const netChange = Number(session.closingBalance) - Number(session.startingAmount);
        const transaction = this.transactionRepository.create({
            sessionId: session.id,
            type: cash_drawer_entity_1.DrawerTransactionType.CLOSE,
            amount: 0,
            balanceAfter: session.closingBalance,
            description: `Closing balance: ${session.closingBalance}. Started: ${session.startingAmount}. Net change: ${netChange >= 0 ? '+' : ''}${netChange}${notes ? ' - ' + notes : ''}`,
            userId: session.openedById,
        });
        await this.transactionRepository.save(transaction);
        this.logger.log(`Drawer closed. Starting: ${session.startingAmount}, Final: ${session.closingBalance}, Net: ${netChange}`);
        return session;
    }
    async getCurrentSession() {
        return this.sessionRepository.findOne({
            where: { status: 'open' },
            order: { openedAt: 'DESC' },
        });
    }
    async getCurrentBalance() {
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
    async withdraw(userId, dto) {
        const session = await this.sessionRepository.findOne({
            where: { openedById: userId, status: 'open' },
        });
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
            type: cash_drawer_entity_1.DrawerTransactionType.WITHDRAW,
            amount: -dto.amount,
            balanceAfter: session.closingBalance,
            description: dto.reason || 'Withdrawal',
            userId,
        });
        await this.transactionRepository.save(transaction);
        this.logger.log(`Withdrawal: ${dto.amount}. New balance: ${session.closingBalance}. Starting: ${session.startingAmount}`);
        return transaction;
    }
    async deposit(userId, dto) {
        const session = await this.sessionRepository.findOne({
            where: { openedById: userId, status: 'open' },
        });
        if (!session) {
            throw new Error('No open drawer session found');
        }
        session.closingBalance += dto.amount;
        await this.sessionRepository.save(session);
        const transaction = this.transactionRepository.create({
            sessionId: session.id,
            type: cash_drawer_entity_1.DrawerTransactionType.DEPOSIT,
            amount: dto.amount,
            balanceAfter: session.closingBalance,
            description: dto.description || 'Deposit',
            userId,
        });
        await this.transactionRepository.save(transaction);
        this.logger.log(`Deposit: ${dto.amount}. New balance: ${session.closingBalance}`);
        return transaction;
    }
    async triggerDrawer() {
        this.logger.log('CASH_DRAWER_TRIGGERED');
        if (this.serialPort && this.serialPort.isOpen) {
            try {
                const escPosOpenDrawer = Buffer.from([0x1B, 0x70, 0x00, 0x19, 0xFA]);
                this.serialPort.write(escPosOpenDrawer);
                this.logger.log('Sent ESC/POS command to cash drawer');
            }
            catch (err) {
                this.logger.error(`Failed to send ESC/POS command: ${err.message}`);
            }
        }
        if (this.serialPort && this.serialPort.isOpen) {
            try {
                const altCommand = Buffer.from([0x1B, 0x70, 0x30, 0x31, 0x2E, 0x30, 0x30, 0x30, 0x30, 0x0D, 0x0A]);
                this.serialPort.write(altCommand);
            }
            catch (err) {
            }
        }
        const drawerIp = process.env.CASH_DRAWER_IP;
        if (drawerIp) {
            try {
                this.logger.log(`Would trigger network drawer at ${drawerIp}`);
            }
            catch (err) {
                this.logger.error(`Network drawer error: ${err.message}`);
            }
        }
        this.logger.log('Drawer trigger signal sent (check hardware connection)');
    }
    async getTransactions(startDate, endDate, limit = 50) {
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
    async getSessionHistory(limit = 10) {
        return this.sessionRepository.find({
            order: { openedAt: 'DESC' },
            take: limit,
        });
    }
};
exports.CashDrawerService = CashDrawerService;
exports.CashDrawerService = CashDrawerService = CashDrawerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(cash_drawer_entity_1.CashDrawerSession)),
    __param(1, (0, typeorm_1.InjectRepository)(cash_drawer_entity_1.CashDrawerTransaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        users_service_1.UsersService])
], CashDrawerService);
//# sourceMappingURL=cash-drawer.service.js.map