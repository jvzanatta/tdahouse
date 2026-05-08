import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Request,
} from '@nestjs/common';
import { ChoresService } from './chores.service';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from '../common/jwt.strategy';
import type { CreateChoreDto, UpdateChoreDto } from '@shared/chore';

@Controller('chores')
export class ChoresController {
  constructor(
    private readonly choresService: ChoresService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  async getChores(
    @Request() req: { user: JwtPayload },
    @Query('date') date: string,
  ) {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('date query parameter is required (YYYY-MM-DD)');
    }
    const user = await this.usersService.findById(req.user.sub);
    return this.choresService.findForDate(
      req.user.sub,
      date,
      user.sortPreference,
    );
  }

  @Post()
  create(@Request() req: { user: JwtPayload }, @Body() dto: CreateChoreDto) {
    return this.choresService.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(
    @Request() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() dto: UpdateChoreDto,
  ) {
    return this.choresService.update(req.user.sub, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Request() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.choresService.remove(req.user.sub, id);
  }
}
