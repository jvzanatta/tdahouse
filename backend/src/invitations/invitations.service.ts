import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'crypto';
import { In, Repository } from 'typeorm';
import { GroupInvitation, InviteStatus } from './group-invitation.entity';
import { Group } from '../groups/group.entity';
import { User } from '../users/user.entity';
import { UserGroup, GroupRole } from '../groups/user-group.entity';
import { MailService } from '../mail/mail.service';
import type { SendInviteDto } from '@shared/invitation';

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function deriveDisplayName(email: string): string {
  return email.split('@')[0];
}

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(GroupInvitation)
    private readonly invitationsRepo: Repository<GroupInvitation>,
    @InjectRepository(UserGroup)
    private readonly userGroupRepo: Repository<UserGroup>,
    @InjectRepository(Group)
    private readonly groupsRepo: Repository<Group>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly mailService: MailService,
  ) {}

  async sendInvite(
    callerUserId: string,
    groupId: string,
    dto: SendInviteDto,
  ): Promise<GroupInvitation> {
    const email = dto.email.toLowerCase().trim();

    const caller = await this.usersRepo.findOne({ where: { id: callerUserId } });
    if (!caller) throw new NotFoundException('User not found');

    if (caller.email === email) {
      throw new BadRequestException('Cannot invite yourself');
    }

    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');

    const callerMembership = await this.userGroupRepo.findOne({
      where: { userId: callerUserId, groupId },
    });
    if (!callerMembership) throw new ForbiddenException('Not a member of this group');

    const inviteeUser = await this.usersRepo.findOne({ where: { email } });
    if (inviteeUser) {
      const alreadyMember = await this.userGroupRepo.findOne({
        where: { userId: inviteeUser.id, groupId },
      });
      if (alreadyMember) {
        throw new ConflictException('User is already a member of this group');
      }
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = this.invitationsRepo.create({
      groupId,
      invitedByUserId: callerUserId,
      email,
      tokenHash,
      status: InviteStatus.PENDING,
      expiresAt,
    });
    const saved = await this.invitationsRepo.save(invitation);

    const inviterDisplayName = deriveDisplayName(caller.email);
    await this.mailService.sendInvitationEmail(email, inviterDisplayName, group.name, rawToken);

    return saved;
  }

  async acceptByToken(
    rawToken: string,
    acceptingUserId: string,
  ): Promise<{ groupId: string; groupName: string }> {
    const tokenHash = hashToken(rawToken);
    const invitation = await this.invitationsRepo.findOne({
      where: { tokenHash },
      relations: ['group'],
    });

    if (!invitation) throw new NotFoundException('Invitation not found');

    if (invitation.status !== InviteStatus.PENDING) {
      throw new GoneException('Invitation is no longer valid');
    }

    if (invitation.expiresAt < new Date()) {
      invitation.status = InviteStatus.EXPIRED;
      await this.invitationsRepo.save(invitation);
      throw new GoneException('Invitation is no longer valid');
    }

    const alreadyMember = await this.userGroupRepo.findOne({
      where: { userId: acceptingUserId, groupId: invitation.groupId },
    });
    if (!alreadyMember) {
      const membership = this.userGroupRepo.create({
        userId: acceptingUserId,
        groupId: invitation.groupId,
        role: GroupRole.MEMBER,
      });
      await this.userGroupRepo.save(membership);
    }

    await this.invitationsRepo.update(
      { email: invitation.email, groupId: invitation.groupId, status: InviteStatus.PENDING },
      { status: InviteStatus.ACCEPTED },
    );

    return { groupId: invitation.groupId, groupName: invitation.group.name };
  }

  async autoAcceptForEmail(email: string, newUserId: string): Promise<void> {
    const pending = await this.invitationsRepo.find({
      where: { email: email.toLowerCase(), status: InviteStatus.PENDING },
      relations: ['group'],
    });

    const validInvites = pending.filter((inv) => inv.expiresAt >= new Date());

    for (const invitation of validInvites) {
      const alreadyMember = await this.userGroupRepo.findOne({
        where: { userId: newUserId, groupId: invitation.groupId },
      });
      if (!alreadyMember) {
        const membership = this.userGroupRepo.create({
          userId: newUserId,
          groupId: invitation.groupId,
          role: GroupRole.MEMBER,
        });
        await this.userGroupRepo.save(membership);
      }
    }

    if (validInvites.length > 0) {
      const validIds = validInvites.map((inv) => inv.id);
      await this.invitationsRepo.update(
        { id: In(validIds) },
        { status: InviteStatus.ACCEPTED },
      );
    }

    const expired = pending.filter((inv) => inv.expiresAt < new Date());
    if (expired.length > 0) {
      const expiredIds = expired.map((inv) => inv.id);
      await this.invitationsRepo.update(
        { id: In(expiredIds) },
        { status: InviteStatus.EXPIRED },
      );
    }
  }

  async listPending(groupId: string, callerUserId: string): Promise<GroupInvitation[]> {
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');
    if (group.creatorId !== callerUserId) throw new ForbiddenException('Only the group owner can view invitations');

    return this.invitationsRepo.find({
      where: { groupId, status: InviteStatus.PENDING },
      order: { createdAt: 'DESC' },
    });
  }

  async cancelInvitation(
    groupId: string,
    invitationId: string,
    callerUserId: string,
  ): Promise<void> {
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');
    if (group.creatorId !== callerUserId) throw new ForbiddenException('Only the group owner can cancel invitations');

    const invitation = await this.invitationsRepo.findOne({
      where: { id: invitationId, groupId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.status !== InviteStatus.PENDING) {
      throw new ConflictException('Invitation is not pending');
    }

    invitation.status = InviteStatus.CANCELLED;
    await this.invitationsRepo.save(invitation);
  }

  async resendInvitation(
    groupId: string,
    invitationId: string,
    callerUserId: string,
  ): Promise<GroupInvitation> {
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');
    if (group.creatorId !== callerUserId) throw new ForbiddenException('Only the group owner can resend invitations');

    const invitation = await this.invitationsRepo.findOne({
      where: { id: invitationId, groupId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.status !== InviteStatus.PENDING) {
      throw new ConflictException('Invitation is not pending');
    }

    const rawToken = randomBytes(32).toString('hex');
    invitation.tokenHash = hashToken(rawToken);
    invitation.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const updated = await this.invitationsRepo.save(invitation);

    const caller = await this.usersRepo.findOne({ where: { id: callerUserId } });
    const inviterDisplayName = deriveDisplayName(caller?.email ?? '');
    await this.mailService.sendInvitationEmail(invitation.email, inviterDisplayName, group.name, rawToken);

    return updated;
  }
}
