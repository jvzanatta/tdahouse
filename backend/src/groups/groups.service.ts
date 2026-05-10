import
  {
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {
  CreateGroupDto,
  GroupMember,
  UpdateGroupDto,
} from '@shared/group';
import { QueryFailedError, Repository } from 'typeorm';
import { Group } from './group.entity';
import { GroupRole, UserGroup } from './user-group.entity';

function deriveDisplayName(email: string): string {
  return email.split('@')[0];
}

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group)
    private readonly groupsRepo: Repository<Group>,
    @InjectRepository(UserGroup)
    private readonly userGroupRepo: Repository<UserGroup>,
  ) {}

  async findAll(userId: string): Promise<Group[]> {
    const memberships = await this.userGroupRepo.find({
      where: { userId },
      relations: ['group'],
    });
    return memberships
      .map((m) => m.group)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async findOneByUser(userId: string, groupId: string): Promise<Group | null> {
    const membership = await this.userGroupRepo.findOne({
      where: { userId, groupId },
      relations: ['group'],
    });
    return membership?.group ?? null;
  }

  async assertMember(userId: string, groupId: string): Promise<void> {
    const membership = await this.userGroupRepo.findOne({
      where: { userId, groupId },
    });
    if (!membership) throw new ForbiddenException('Not a member of this group');
  }

  async create(userId: string, dto: CreateGroupDto): Promise<Group> {
    const trimmed = dto.name.trim();
    if (!trimmed) throw new ConflictException('Group name cannot be empty');

    const memberships = await this.userGroupRepo.find({ where: { userId } });
    const ownedGroupIds = memberships
      .filter((m) => m.role === GroupRole.OWNER)
      .map((m) => m.groupId);

    let maxOrder = -1;
    if (ownedGroupIds.length > 0) {
      const result = await this.groupsRepo
        .createQueryBuilder('g')
        .select('MAX(g.displayOrder)', 'max')
        .where('g.id IN (:...ids)', { ids: ownedGroupIds })
        .getRawOne<{ max: number | null }>();
      maxOrder = result?.max ?? -1;
    }

    const group = this.groupsRepo.create({
      creatorId: userId,
      name: trimmed,
      displayOrder: maxOrder + 1,
    });

    let saved: Group;
    try {
      saved = await this.groupsRepo.save(group);
    } catch (e) {
      if (
        e instanceof QueryFailedError &&
        (e as unknown as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          `A group named "${trimmed}" already exists.`,
        );
      }
      throw e;
    }

    const membership = this.userGroupRepo.create({
      userId,
      groupId: saved.id,
      role: GroupRole.OWNER,
    });
    await this.userGroupRepo.save(membership);

    return saved;
  }

  async rename(
    userId: string,
    groupId: string,
    dto: UpdateGroupDto,
  ): Promise<Group> {
    const group = await this.findOwned(userId, groupId);
    const trimmed = dto.name.trim();
    if (!trimmed) throw new ConflictException('Group name cannot be empty');
    group.name = trimmed;

    try {
      return await this.groupsRepo.save(group);
    } catch (e) {
      if (
        e instanceof QueryFailedError &&
        (e as unknown as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          `A group named "${trimmed}" already exists.`,
        );
      }
      throw e;
    }
  }

  async remove(userId: string, groupId: string): Promise<void> {
    const group = await this.findOwned(userId, groupId);
    await this.groupsRepo.remove(group);
  }

  async getMembers(
    callerUserId: string,
    groupId: string,
  ): Promise<GroupMember[]> {
    await this.assertMember(callerUserId, groupId);

    const memberships = await this.userGroupRepo.find({
      where: { groupId },
      relations: ['user'],
    });

    return memberships.map((m) => ({
      userId: m.userId,
      displayName: deriveDisplayName(m.user.email),
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
    }));
  }

  async leaveGroup(userId: string, groupId: string): Promise<void> {
    const membership = await this.userGroupRepo.findOne({
      where: { userId, groupId },
    });
    if (!membership) throw new ForbiddenException('Not a member of this group');
    if (membership.role === GroupRole.OWNER) {
      throw new ForbiddenException('Group owner cannot leave the group');
    }
    await this.userGroupRepo.remove(membership);
  }

  private async findOwned(userId: string, groupId: string): Promise<Group> {
    const group = await this.groupsRepo.findOne({
      where: { id: groupId, creatorId: userId },
    });
    if (!group) throw new NotFoundException('Group not found');
    return group;
  }
}
