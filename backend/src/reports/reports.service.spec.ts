import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReportsService } from './reports.service';
import { Chore, Weekday } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { Group } from '../groups/group.entity';
import { UserGroup } from '../groups/user-group.entity';

function makeQb(result: unknown) {
  return {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue(result),
  };
}

const USER_ID = 'user-1';

function makeChore(overrides: Partial<Chore> = {}): Chore {
  return {
    id: 'chore-1',
    userId: USER_ID,
    name: 'Dishes',
    recurringDays: [Weekday.MONDAY],
    groupId: null,
    group: null,
    alarmTime: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    completions: [],
    user: {} as never,
    ...overrides,
  };
}

function makeCompletion(choreId: string, date: string, completed: boolean): ChoreCompletion {
  return {
    id: 'cc-1',
    choreId,
    userId: USER_ID,
    date,
    completed,
    choreName: null,
    completerName: null,
    createdAt: new Date(),
    recordedAt: new Date(),
    chore: {} as never,
    user: {} as never,
  };
}

const WEEKDAY_BY_INDEX: Weekday[] = [
  Weekday.SUNDAY,
  Weekday.MONDAY,
  Weekday.TUESDAY,
  Weekday.WEDNESDAY,
  Weekday.THURSDAY,
  Weekday.FRIDAY,
  Weekday.SATURDAY,
];

function todayWeekday(): Weekday {
  return WEEKDAY_BY_INDEX[new Date().getDay()];
}

describe('ReportsService', () => {
  let service: ReportsService;
  let choresQb: ReturnType<typeof makeQb>;
  let completionsQb: ReturnType<typeof makeQb>;

  const choresRepo = { createQueryBuilder: jest.fn() };
  const completionsRepo = { createQueryBuilder: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: getRepositoryToken(Chore), useValue: choresRepo },
        { provide: getRepositoryToken(ChoreCompletion), useValue: completionsRepo },
        { provide: getRepositoryToken(Group), useValue: {} },
        { provide: getRepositoryToken(UserGroup), useValue: {} },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  function setupChores(chores: Chore[]) {
    choresQb = makeQb(chores);
    choresRepo.createQueryBuilder.mockReturnValue(choresQb);
  }

  function setupCompletions(completions: ChoreCompletion[]) {
    completionsQb = makeQb(completions);
    completionsRepo.createQueryBuilder.mockReturnValue(completionsQb);
  }

  it('returns empty array when user has no chores', async () => {
    setupChores([]);
    setupCompletions([]);
    const rows = await service.getHistory(USER_ID);
    expect(rows).toEqual([]);
  });

  it('emits a row for a chore scheduled on a weekday that falls in window', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const chore = makeChore({ recurringDays: [weekday] });

    setupChores([chore]);
    setupCompletions([makeCompletion(chore.id, dateStr, true)]);

    const rows = await service.getHistory(USER_ID);
    expect(rows.some(r => r.date === dateStr && r.choreName === 'Dishes')).toBe(true);
  });

  it('does NOT emit a row for a chore not scheduled on a given weekday', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const otherDay = Object.values(Weekday).find((d) => d !== weekday)!;
    const chore = makeChore({ recurringDays: [otherDay] });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    const todayRows = rows.filter(r => r.date === dateStr && r.choreName === 'Dishes');
    expect(todayRows).toHaveLength(0);
  });

  it('sets status completed when completion record is true', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const chore = makeChore({ recurringDays: [weekday] });

    setupChores([chore]);
    setupCompletions([makeCompletion(chore.id, dateStr, true)]);

    const rows = await service.getHistory(USER_ID);
    const row = rows.find(r => r.date === dateStr);
    expect(row?.status).toBe('completed');
  });

  it('sets status missed when completion record is false', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const chore = makeChore({ recurringDays: [weekday] });

    setupChores([chore]);
    setupCompletions([makeCompletion(chore.id, dateStr, false)]);

    const rows = await service.getHistory(USER_ID);
    const row = rows.find(r => r.date === dateStr);
    expect(row?.status).toBe('missed');
  });

  it('sets status missed when no completion record exists', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const chore = makeChore({ recurringDays: [weekday] });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    const row = rows.find(r => r.date === dateStr);
    expect(row?.status).toBe('missed');
  });

  it('populates group field for group chores', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const group = { id: 'g-1', name: 'Kitchen' } as Group;
    const chore = makeChore({ recurringDays: [weekday], groupId: 'g-1', group });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    const row = rows.find(r => r.date === dateStr);
    expect(row?.group).toBe('Kitchen');
  });

  it('sets empty group for personal chores', async () => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    const weekday = todayWeekday();
    const chore = makeChore({ recurringDays: [weekday] });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    const row = rows.find(r => r.date === dateStr);
    expect(row?.group).toBe('');
  });

  it('returns rows sorted by date descending', async () => {
    const chore = makeChore({ recurringDays: Object.values(Weekday) as Weekday[] });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1].date >= rows[i].date).toBe(true);
    }
  });

  it('includes the boundary start date when chore is scheduled that day', async () => {
    const start = new Date();
    start.setMonth(start.getMonth() - 6);
    const startStr = start.toISOString().slice(0, 10);
    const chore = makeChore({ recurringDays: Object.values(Weekday) as Weekday[] });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    expect(rows.some(r => r.date === startStr)).toBe(true);
  });

  it('includes today when chore is scheduled today', async () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const chore = makeChore({ recurringDays: [todayWeekday()] });

    setupChores([chore]);
    setupCompletions([]);

    const rows = await service.getHistory(USER_ID);
    expect(rows.some(r => r.date === todayStr)).toBe(true);
  });
});
