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
  Request,
} from '@nestjs/common';
import { GroupsService } from './groups.service';
import type { JwtPayload } from '../common/jwt.strategy';
import type { CreateGroupDto, UpdateGroupDto } from '@shared/group';

@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Get()
  findAll(@Request() req: { user: JwtPayload }) {
    return this.groupsService.findAll(req.user.sub);
  }

  @Post()
  create(
    @Request() req: { user: JwtPayload },
    @Body() dto: CreateGroupDto,
  ) {
    return this.groupsService.create(req.user.sub, dto);
  }

  @Patch(':id')
  rename(
    @Request() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() dto: UpdateGroupDto,
  ) {
    return this.groupsService.rename(req.user.sub, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Request() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.groupsService.remove(req.user.sub, id);
  }
}
