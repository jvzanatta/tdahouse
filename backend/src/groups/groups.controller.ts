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
import { InvitationsService } from '../invitations/invitations.service';
import type { JwtPayload } from '../common/jwt.strategy';
import type { CreateGroupDto, UpdateGroupDto } from '@shared/group';
import type { SendInviteDto } from '@shared/invitation';

@Controller('groups')
export class GroupsController {
  constructor(
    private readonly groupsService: GroupsService,
    private readonly invitationsService: InvitationsService,
  ) {}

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

  @Get(':id/members')
  getMembers(@Request() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.groupsService.getMembers(req.user.sub, id);
  }

  @Delete(':id/members/me')
  @HttpCode(HttpStatus.NO_CONTENT)
  leaveGroup(@Request() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.groupsService.leaveGroup(req.user.sub, id);
  }

  @Post(':id/invitations')
  @HttpCode(HttpStatus.CREATED)
  sendInvite(
    @Request() req: { user: JwtPayload },
    @Param('id') id: string,
    @Body() dto: SendInviteDto,
  ) {
    return this.invitationsService.sendInvite(req.user.sub, id, dto);
  }

  @Get(':id/invitations')
  listInvitations(
    @Request() req: { user: JwtPayload },
    @Param('id') id: string,
  ) {
    return this.invitationsService.listPending(id, req.user.sub);
  }

  @Delete(':id/invitations/:invitationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancelInvitation(
    @Request() req: { user: JwtPayload },
    @Param('id') id: string,
    @Param('invitationId') invitationId: string,
  ) {
    return this.invitationsService.cancelInvitation(id, invitationId, req.user.sub);
  }

  @Post(':id/invitations/:invitationId/resend')
  resendInvitation(
    @Request() req: { user: JwtPayload },
    @Param('id') id: string,
    @Param('invitationId') invitationId: string,
  ) {
    return this.invitationsService.resendInvitation(id, invitationId, req.user.sub);
  }
}
