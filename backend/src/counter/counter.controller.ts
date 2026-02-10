import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CounterService } from './counter.service';
import { CreateCounterDto } from './dto/create-counter.dto';
import { UpdateCounterDto } from './dto/update-counter.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('counters')
@Controller('counters')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CounterController {
  constructor(private readonly counterService: CounterService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create counter' })
  create(@Body() createCounterDto: CreateCounterDto) {
    return this.counterService.create(createCounterDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all counters' })
  findAll() {
    return this.counterService.findAll();
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active counters' })
  findActive() {
    return this.counterService.findActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get counter by ID' })
  findOne(@Param('id') id: string) {
    return this.counterService.findById(id);
  }

  @Post(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Update counter' })
  update(@Param('id') id: string, @Body() updateCounterDto: UpdateCounterDto) {
    return this.counterService.update(id, updateCounterDto);
  }

  @Post(':id/assign')
  @ApiOperation({ summary: 'Assign user to counter' })
  assignUser(@Param('id') id: string, @Request() req: any) {
    return this.counterService.assignUser(id, req.user.id);
  }

  @Post(':id/release')
  @ApiOperation({ summary: 'Release counter' })
  releaseCounter(@Param('id') id: string) {
    return this.counterService.releaseCounter(id);
  }

  @Post(':id/cash')
  @ApiOperation({ summary: 'Update counter cash' })
  updateCash(@Param('id') id: string, @Body('amount') amount: number) {
    return this.counterService.updateCash(id, amount);
  }

  @Post(':id/deactivate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Deactivate counter' })
  deactivate(@Param('id') id: string) {
    return this.counterService.deactivate(id);
  }
}
