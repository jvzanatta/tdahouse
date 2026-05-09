import
  {
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { CreateGroupDto, UpdateGroupDto } from '@shared/group';
import { QueryFailedError, Repository } from 'typeorm';
import { Group } from './group.entity';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group)
    private readonly groupsRepo: Repository<Group>,
  ) {}

  findAll(userId: string): Promise<Group[]> {
    return this.groupsRepo.find({
      where: { userId },
      order: { displayOrder: 'ASC' },
    });
  }

  async findOneByUser(userId: string, groupId: string): Promise<Group | null> {
    return this.groupsRepo.findOne({ where: { id: groupId, userId } });
  }

  async create(userId: string, dto: CreateGroupDto): Promise<Group> {
    const trimmed = dto.name.trim();
    if (!trimmed) throw new ConflictException('Group name cannot be empty');

    const result = await this.groupsRepo
      .createQueryBuilder('g')
      .select('MAX(g.displayOrder)', 'max')
      .where('g.userId = :userId', { userId })
      .getRawOne<{ max: number | null }>();

    const max = result?.max;

    const group = this.groupsRepo.create({
      userId,
      name: trimmed,
      displayOrder: (max ?? -1) + 1,
    });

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

  private async findOwned(userId: string, groupId: string): Promise<Group> {
    const group = await this.groupsRepo.findOne({
      where: { id: groupId, userId },
    });
    if (!group) throw new NotFoundException('Group not found');
    return group;
  }
}
