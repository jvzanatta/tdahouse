import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CompletionsService } from './completions.service';
import { ChoreCompletion } from './chore-completion.entity';
import { Chore, Weekday } from '../chores/chore.entity';
import { UserGroup, GroupRole } from '../groups/user-group.entity';
import { User } from '../users/user.entity';

const userId = 'user-1';
const choreId = 'chore-1';
const groupId = 'group-1';
const date = '2026-05-04';

const mockChore: Chore = {
  id: choreId,
  userId,
  name: 'Laundry',
  recurringDays: [Weekday.MONDAY],
  groupId: null,
  alarmTime: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  user: {} as never,
  group: null,
  completions: [],
};

const mockGroupChore: Chore = {
  ...mockChore,
  userId: 'other-user',
  groupId,
};

function makeRow(
  id: string,
  choreName: string | null,
  completerName: string | null,
  rowDate: string,
  createdAt: Date,
): ChoreCompletion {
  return {
    id,
    choreId,
    userId,
    date: rowDate,
    completed: true,
    choreName,
    completerName,
    createdAt,
    recordedAt: createdAt,
    chore: null,
    user: {} as never,
  } as ChoreCompletion;
}

function makeQb(rows: ChoreCompletion[]) {
  const qb = {
    leftJoin: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    addOrderBy: jest.fn(),
    limit: jest.fn(),
    andWhere: jest.fn(),
    getMany: jest.fn().mockResolvedValue(rows),
  };
  qb.leftJoin.mockReturnValue(qb);
  qb.where.mockReturnValue(qb);
  qb.orderBy.mockReturnValue(qb);
  qb.addOrderBy.mockReturnValue(qb);
  qb.limit.mockReturnValue(qb);
  qb.andWhere.mockReturnValue(qb);
  return qb;
}

describe('CompletionsService', () => {
  let service: CompletionsService;

  const completionsRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const choresRepo = {
    findOne: jest.fn(),
  };
  const userGroupRepo = {
    findOne: jest.fn(),
  };
  const usersRepo = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompletionsService,
        { provide: getRepositoryToken(ChoreCompletion), useValue: completionsRepo },
        { provide: getRepositoryToken(Chore), useValue: choresRepo },
        { provide: getRepositoryToken(UserGroup), useValue: userGroupRepo },
        { provide: getRepositoryToken(User), useValue: usersRepo },
      ],
    }).compile();
    service = module.get<CompletionsService>(CompletionsService);
  });

  // ── upsert ────────────────────────────────────────────────────────────────

  it('creates a completion record when none exists', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    usersRepo.findOne.mockResolvedValue({ displayName: 'Alice', email: 'alice@test.com' });
    completionsRepo.findOne.mockResolvedValue(null);
    const newRecord = { id: 'cc-1', choreId, userId, date, completed: true } as ChoreCompletion;
    completionsRepo.create.mockReturnValue(newRecord);
    completionsRepo.save.mockResolvedValue(newRecord);

    const result = await service.upsert(userId, choreId, date, true);
    expect(result.completed).toBe(true);
    expect(completionsRepo.create).toHaveBeenCalled();
  });

  it('captures choreName and completerName snapshots on insert', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    usersRepo.findOne.mockResolvedValue({ displayName: 'Alice', email: 'alice@test.com' });
    completionsRepo.findOne.mockResolvedValue(null);
    completionsRepo.create.mockImplementation((data: Partial<ChoreCompletion>) => data as ChoreCompletion);
    completionsRepo.save.mockImplementation((r: ChoreCompletion) => Promise.resolve(r));

    await service.upsert(userId, choreId, date, true);
    expect(completionsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ choreName: 'Laundry', completerName: 'Alice' }),
    );
  });

  it('falls back to email when displayName is null', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    usersRepo.findOne.mockResolvedValue({ displayName: null, email: 'alice@test.com' });
    completionsRepo.findOne.mockResolvedValue(null);
    completionsRepo.create.mockImplementation((data: Partial<ChoreCompletion>) => data as ChoreCompletion);
    completionsRepo.save.mockImplementation((r: ChoreCompletion) => Promise.resolve(r));

    await service.upsert(userId, choreId, date, true);
    expect(completionsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ completerName: 'alice@test.com' }),
    );
  });

  it('updates completed on existing record', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    const existing = { id: 'cc-1', choreId, userId, date, completed: true } as ChoreCompletion;
    completionsRepo.findOne.mockResolvedValue(existing);
    completionsRepo.save.mockImplementation((r: ChoreCompletion) => Promise.resolve(r));

    const result = await service.upsert(userId, choreId, date, false);
    expect(result.completed).toBe(false);
  });

  it('throws ForbiddenException when chore belongs to different user', async () => {
    choresRepo.findOne.mockResolvedValue({ ...mockChore, userId: 'other-user' });
    await expect(service.upsert(userId, choreId, date, true)).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when chore does not exist', async () => {
    choresRepo.findOne.mockResolvedValue(null);
    await expect(service.upsert(userId, choreId, date, true)).rejects.toThrow(NotFoundException);
  });

  it('allows group member to toggle a group chore', async () => {
    choresRepo.findOne.mockResolvedValue(mockGroupChore);
    userGroupRepo.findOne.mockResolvedValue({ userId, groupId, role: GroupRole.MEMBER } as UserGroup);
    usersRepo.findOne.mockResolvedValue({ displayName: 'Alice', email: 'alice@test.com' });
    completionsRepo.findOne.mockResolvedValue(null);
    const newRecord = { choreId, userId, date, completed: true } as ChoreCompletion;
    completionsRepo.create.mockReturnValue(newRecord);
    completionsRepo.save.mockResolvedValue(newRecord);

    const result = await service.upsert(userId, choreId, date, true);
    expect(result.completed).toBe(true);
  });

  it('throws ForbiddenException when non-member tries to toggle a group chore', async () => {
    choresRepo.findOne.mockResolvedValue(mockGroupChore);
    userGroupRepo.findOne.mockResolvedValue(null);
    await expect(service.upsert('stranger', choreId, date, true)).rejects.toThrow(ForbiddenException);
  });

  // ── getHistory ────────────────────────────────────────────────────────────

  describe('getHistory', () => {
    const t1 = new Date('2026-05-04T10:00:00.000Z');
    const t2 = new Date('2026-05-03T09:00:00.000Z');

    it('returns first page with null nextCursor when results ≤ limit', async () => {
      const rows = [makeRow('cc-1', 'Laundry', 'Alice', '2026-05-04', t1)];
      const qb = makeQb(rows);
      completionsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.getHistory(userId);

      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toMatchObject({ id: 'cc-1', choreName: 'Laundry', completedBy: 'Alice', date: '2026-05-04' });
      expect(result.nextCursor).toBeNull();
    });

    it('returns sliced items and encoded nextCursor when results > limit', async () => {
      const rows = Array.from({ length: 21 }, (_, i) =>
        makeRow(`cc-${i}`, 'Dishes', 'Bob', '2026-05-04', new Date(t1.getTime() - i * 1000)),
      );
      const qb = makeQb(rows);
      completionsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.getHistory(userId, undefined, 20);

      expect(result.items).toHaveLength(20);
      expect(result.nextCursor).not.toBeNull();
      const decoded = JSON.parse(Buffer.from(result.nextCursor!, 'base64').toString('utf8')) as { createdAt: string; id: string };
      expect(decoded.id).toBe('cc-19');
    });

    it('calls andWhere with cursor conditions when cursor is provided', async () => {
      const cursor = Buffer.from(JSON.stringify({ createdAt: t1.toISOString(), id: 'cc-0' })).toString('base64');
      const rows = [makeRow('cc-1', 'Laundry', 'Alice', '2026-05-03', t2)];
      const qb = makeQb(rows);
      completionsRepo.createQueryBuilder.mockReturnValue(qb);

      await service.getHistory(userId, cursor);

      expect(qb.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('cursorCreatedAt'),
        expect.objectContaining({ cursorId: 'cc-0', cursorCreatedAt: t1.toISOString() }),
      );
    });

    it('maps null choreName to "Unknown chore" and null completerName to "Unknown"', async () => {
      const rows = [makeRow('cc-1', null, null, '2026-05-04', t1)];
      const qb = makeQb(rows);
      completionsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.getHistory(userId);

      expect(result.items[0].choreName).toBe('Unknown chore');
      expect(result.items[0].completedBy).toBe('Unknown');
    });

    it('clamps limit to 1–50 range', async () => {
      const qb = makeQb([]);
      completionsRepo.createQueryBuilder.mockReturnValue(qb);

      await service.getHistory(userId, undefined, 0);
      expect(qb.limit).toHaveBeenCalledWith(2); // safeLimit(1) + 1

      qb.limit.mockClear();
      await service.getHistory(userId, undefined, 999);
      expect(qb.limit).toHaveBeenCalledWith(51); // safeLimit(50) + 1
    });

    it('silently ignores a malformed cursor and returns first page', async () => {
      const rows = [makeRow('cc-1', 'Laundry', 'Alice', '2026-05-04', t1)];
      const qb = makeQb(rows);
      completionsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.getHistory(userId, 'not-valid-base64-json!!!');

      expect(result.items).toHaveLength(1);
      expect(qb.andWhere).not.toHaveBeenCalled();
    });
  });
});
