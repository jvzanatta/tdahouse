import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChoreCompletion } from './chore-completion.entity';
import { Chore } from '../chores/chore.entity';
import { UserGroup } from '../groups/user-group.entity';
import { User } from '../users/user.entity';
import type { HistoryPage, HistoryEntry } from '@shared/history';

interface CursorPayload {
  createdAt: string;
  id: string;
}

@Injectable()
export class CompletionsService {
  constructor(
    @InjectRepository(ChoreCompletion)
    private readonly completionsRepo: Repository<ChoreCompletion>,
    @InjectRepository(Chore)
    private readonly choresRepo: Repository<Chore>,
    @InjectRepository(UserGroup)
    private readonly userGroupRepo: Repository<UserGroup>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async upsert(
    userId: string,
    choreId: string,
    date: string,
    completed: boolean,
  ): Promise<ChoreCompletion> {
    const chore = await this.choresRepo.findOne({ where: { id: choreId } });
    if (!chore) throw new NotFoundException('Chore not found');

    if (chore.groupId) {
      const membership = await this.userGroupRepo.findOne({
        where: { userId, groupId: chore.groupId },
      });
      if (!membership) throw new ForbiddenException();
    } else if (chore.userId !== userId) {
      throw new ForbiddenException();
    }

    const existing = await this.completionsRepo.findOne({
      where: { choreId, date },
    });

    if (existing) {
      existing.completed = completed;
      return this.completionsRepo.save(existing);
    }

    const user = await this.usersRepo.findOne({ where: { id: userId } });
    const completerName = user?.displayName ?? user?.email ?? null;

    const record = this.completionsRepo.create({
      choreId,
      userId,
      date,
      completed,
      choreName: chore.name,
      completerName,
    });
    return this.completionsRepo.save(record);
  }

  async getHistory(
    userId: string,
    cursor?: string,
    limit = 20,
  ): Promise<HistoryPage> {
    const safeLimit = Math.min(Math.max(limit, 1), 50);

    let cursorPayload: CursorPayload | undefined;
    if (cursor) {
      try {
        cursorPayload = JSON.parse(
          Buffer.from(cursor, 'base64').toString('utf8'),
        ) as CursorPayload;
      } catch {
        cursorPayload = undefined;
      }
    }

    const qb = this.completionsRepo
      .createQueryBuilder('cc')
      .leftJoin('cc.chore', 'c')
      .leftJoin(
        UserGroup,
        'ug',
        'ug.groupId = c.groupId AND ug.userId = :userId',
        { userId },
      )
      .where(
        '(cc.userId = :userId OR (c.groupId IS NOT NULL AND ug.id IS NOT NULL))',
        { userId },
      )
      .orderBy('cc.createdAt', 'DESC')
      .addOrderBy('cc.id', 'DESC')
      .limit(safeLimit + 1);

    if (cursorPayload) {
      qb.andWhere(
        '(cc.createdAt < :cursorCreatedAt OR (cc.createdAt = :cursorCreatedAt AND cc.id < :cursorId))',
        {
          cursorCreatedAt: cursorPayload.createdAt,
          cursorId: cursorPayload.id,
        },
      );
    }

    const rows = await qb.getMany();
    const hasMore = rows.length > safeLimit;
    const items = hasMore ? rows.slice(0, safeLimit) : rows;

    const lastItem = items[items.length - 1];
    const nextCursor =
      hasMore && lastItem
        ? Buffer.from(
            JSON.stringify({
              createdAt: lastItem.createdAt.toISOString(),
              id: lastItem.id,
            }),
          ).toString('base64')
        : null;

    const historyItems: HistoryEntry[] = items.map((row) => ({
      id: row.id,
      choreName: row.choreName ?? 'Unknown chore',
      completedBy: row.completerName ?? 'Unknown',
      date: row.date,
      createdAt: row.createdAt.toISOString(),
    }));

    return { items: historyItems, nextCursor };
  }
}
