import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { HistoryReportRow } from '@shared/report';
import { Chore, Weekday } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { Group } from '../groups/group.entity';
import { UserGroup } from '../groups/user-group.entity';

const WEEKDAY_INDEX: Weekday[] = [
  Weekday.SUNDAY,
  Weekday.MONDAY,
  Weekday.TUESDAY,
  Weekday.WEDNESDAY,
  Weekday.THURSDAY,
  Weekday.FRIDAY,
  Weekday.SATURDAY,
];

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Chore)
    private readonly choresRepo: Repository<Chore>,
    @InjectRepository(ChoreCompletion)
    private readonly completionsRepo: Repository<ChoreCompletion>,
    @InjectRepository(Group)
    private readonly groupsRepo: Repository<Group>,
    @InjectRepository(UserGroup)
    private readonly userGroupRepo: Repository<UserGroup>,
  ) {}

  async getHistory(userId: string): Promise<HistoryReportRow[]> {
    const today = new Date();
    const start = new Date(today);
    start.setMonth(start.getMonth() - 6);

    const todayStr = toDateStr(today);
    const startStr = toDateStr(start);

    const chores = await this.choresRepo
      .createQueryBuilder('chore')
      .leftJoinAndSelect('chore.group', 'group')
      .where(
        '(chore.userId = :userId AND chore.groupId IS NULL)' +
          ' OR (chore.groupId IS NOT NULL AND chore.groupId IN' +
          ' (SELECT ug."groupId" FROM user_group ug WHERE ug."userId" = :userId))',
        { userId },
      )
      .getMany();

    if (chores.length === 0) return [];

    const choreIds = chores.map((c) => c.id);
    const completions = await this.completionsRepo
      .createQueryBuilder('cc')
      .where('cc.choreId IN (:...choreIds)', { choreIds })
      .andWhere('cc.date BETWEEN :start AND :end', { start: startStr, end: todayStr })
      .getMany();

    const completionMap = new Map<string, boolean>(
      completions.map((cc) => [`${cc.choreId}|${cc.date}`, cc.completed]),
    );

    const rows: HistoryReportRow[] = [];
    const cursor = new Date(start);

    while (toDateStr(cursor) <= todayStr) {
      const dateStr = toDateStr(cursor);
      const weekday = WEEKDAY_INDEX[cursor.getDay()];

      for (const chore of chores) {
        if (chore.recurringDays.includes(weekday)) {
          const completed = completionMap.get(`${chore.id}|${dateStr}`);
          rows.push({
            date: dateStr,
            choreName: chore.name,
            status: completed === true ? 'completed' : 'missed',
            group: chore.group?.name ?? '',
          });
        }
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    rows.sort((a, b) => b.date.localeCompare(a.date));
    return rows;
  }
}
