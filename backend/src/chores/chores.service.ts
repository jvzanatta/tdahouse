import
  {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {
  ChoreWithCompletion,
  CreateChoreDto,
  UpdateChoreDto,
} from '@shared/chore';
import { Repository } from 'typeorm';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { GroupsService } from '../groups/groups.service';
import { SortPreference } from '../users/user.entity';
import { Chore, Weekday } from './chore.entity';

const WEEKDAY_MAP: Record<number, Weekday> = {
  0: Weekday.SUNDAY,
  1: Weekday.MONDAY,
  2: Weekday.TUESDAY,
  3: Weekday.WEDNESDAY,
  4: Weekday.THURSDAY,
  5: Weekday.FRIDAY,
  6: Weekday.SATURDAY,
};

function dateToWeekday(dateStr: string): Weekday {
  const d = new Date(dateStr + 'T00:00:00');
  return WEEKDAY_MAP[d.getDay()];
}

function validateName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new BadRequestException('Chore name cannot be empty');
  if (trimmed.length > 100)
    throw new BadRequestException('Chore name cannot exceed 100 characters');
  return trimmed;
}

function validateDays(days: string[]): Weekday[] {
  if (!days || days.length === 0)
    throw new BadRequestException('At least one recurring day is required');
  const valid = Object.values(Weekday) as string[];
  for (const d of days) {
    if (!valid.includes(d))
      throw new BadRequestException(`Invalid weekday: ${d}`);
  }
  return [...new Set(days)] as Weekday[];
}

const ALARM_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function validateAlarmTime(
  alarmTime: string | null | undefined,
  groupId: string | null,
): string | null | undefined {
  if (alarmTime === undefined) return undefined;
  if (alarmTime === null) return null;
  if (!ALARM_TIME_REGEX.test(alarmTime))
    throw new BadRequestException('alarmTime must be in HH:MM 24-hour format');
  if (groupId !== null)
    throw new BadRequestException('Alarm is not supported for group chores');
  return alarmTime;
}

@Injectable()
export class ChoresService {
  constructor(
    @InjectRepository(Chore)
    private readonly choresRepo: Repository<Chore>,
    @InjectRepository(ChoreCompletion)
    private readonly completionsRepo: Repository<ChoreCompletion>,
    private readonly groupsService: GroupsService,
  ) {}

  async findForDate(
    userId: string,
    dateStr: string,
    sortPreference: SortPreference,
  ): Promise<ChoreWithCompletion[]> {
    const weekday = dateToWeekday(dateStr);

    const chores = await this.choresRepo
      .createQueryBuilder('chore')
      .where(
        '(chore.userId = :userId AND chore.groupId IS NULL)' +
          ' OR (chore.groupId IS NOT NULL AND chore.groupId IN' +
          ' (SELECT ug."groupId" FROM user_group ug WHERE ug."userId" = :userId))',
        { userId },
      )
      .andWhere(':weekday = ANY(chore.recurringDays)', { weekday })
      .orderBy(
        sortPreference === SortPreference.ALPHABETICAL
          ? 'chore.name'
          : 'chore.createdAt',
        'ASC',
      )
      .getMany();

    if (chores.length === 0) return [];

    const choreIds = chores.map((c) => c.id);
    const completions = await this.completionsRepo
      .createQueryBuilder('cc')
      .where('cc.choreId IN (:...choreIds)', { choreIds })
      .andWhere('cc.date = :date', { date: dateStr })
      .getMany();

    const completionMap = new Map(
      completions.map((c) => [c.choreId, c.completed]),
    );

    return chores.map((chore) => ({
      id: chore.id,
      userId: chore.userId,
      name: chore.name,
      recurringDays: chore.recurringDays,

      groupId: chore.groupId,

      alarmTime: chore.alarmTime,
      createdAt: chore.createdAt.toISOString(),
      completedOnDate: completionMap.get(chore.id) ?? false,
    }));
  }

  async create(userId: string, dto: CreateChoreDto): Promise<Chore> {
    const name = validateName(dto.name);
    const recurringDays = validateDays(dto.recurringDays);
    const groupId = await this.resolveGroupId(userId, dto.groupId);
    const alarmTime = validateAlarmTime(dto.alarmTime, groupId) ?? null;
    const chore = this.choresRepo.create({
      userId,
      name,
      recurringDays,
      groupId,
      alarmTime,
    });
    return this.choresRepo.save(chore);
  }

  async update(
    userId: string,
    choreId: string,
    dto: UpdateChoreDto,
  ): Promise<Chore> {
    const chore = await this.findOwned(userId, choreId);
    if (dto.name !== undefined) chore.name = validateName(dto.name);
    if (dto.recurringDays !== undefined)
      chore.recurringDays = validateDays(dto.recurringDays);
    if (dto.groupId !== undefined)
      chore.groupId = await this.resolveGroupId(userId, dto.groupId);

    const effectiveGroupId = chore.groupId;
    if (dto.groupId !== undefined && dto.groupId !== null) {
      chore.alarmTime = null;
    } else {
      const validatedAlarm = validateAlarmTime(dto.alarmTime, effectiveGroupId);
      if (validatedAlarm !== undefined) chore.alarmTime = validatedAlarm;
    }

    return this.choresRepo.save(chore);
  }

  async remove(userId: string, choreId: string): Promise<void> {
    const chore = await this.findOwned(userId, choreId);
    await this.choresRepo.remove(chore);
  }

  private async findOwned(userId: string, choreId: string): Promise<Chore> {
    const chore = await this.choresRepo.findOne({ where: { id: choreId } });
    if (!chore) throw new NotFoundException('Chore not found');
    if (chore.userId !== userId) throw new ForbiddenException();
    return chore;
  }

  private async resolveGroupId(
    userId: string,
    groupId: string | null | undefined,
  ): Promise<string | null> {
    if (groupId === undefined || groupId === null) return groupId ?? null;
    const group = await this.groupsService.findOneByUser(userId, groupId);
    if (!group) throw new BadRequestException('Group not found.');
    return group.id;
  }
}
