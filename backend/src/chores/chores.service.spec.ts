import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ChoresService } from './chores.service';
import { Chore, Weekday } from './chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { GroupsService } from '../groups/groups.service';
import { SortPreference } from '../users/user.entity';

const userId = 'user-1';
const choreId = 'chore-1';
const groupId = 'group-1';

const makeChore = (overrides: Partial<Chore> = {}): Chore => ({
  id: choreId,
  userId,
  name: 'Laundry',
  recurringDays: [Weekday.MONDAY, Weekday.THURSDAY],
  groupId: null,
  alarmTime: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date(),
  user: {} as never,
  group: null,
  completions: [],
  ...overrides,
});

describe('ChoresService', () => {
  let service: ChoresService;

  const choresRepo = {
    createQueryBuilder: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const completionsRepo = {
    createQueryBuilder: jest.fn(),
  };
  const groupsService = {
    findOneByUser: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChoresService,
        { provide: getRepositoryToken(Chore), useValue: choresRepo },
        {
          provide: getRepositoryToken(ChoreCompletion),
          useValue: completionsRepo,
        },
        { provide: GroupsService, useValue: groupsService },
      ],
    }).compile();
    service = module.get<ChoresService>(ChoresService);
  });

  describe('findForDate', () => {
    const buildQb = (results: Chore[]) => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(results),
    });
    const buildCompQb = (results: ChoreCompletion[]) => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(results),
    });

    it('returns only chores matching the given weekday', async () => {
      choresRepo.createQueryBuilder.mockReturnValue(buildQb([makeChore()]));
      completionsRepo.createQueryBuilder.mockReturnValue(buildCompQb([]));
      const result = await service.findForDate(
        userId,
        '2026-05-04',
        SortPreference.CREATION_ORDER,
      ); // Monday
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Laundry');
    });

    it('returns empty array when no chores match', async () => {
      choresRepo.createQueryBuilder.mockReturnValue(buildQb([]));
      const result = await service.findForDate(
        userId,
        '2026-05-04',
        SortPreference.CREATION_ORDER,
      );
      expect(result).toEqual([]);
    });

    it('returns completedOnDate: true when a completion exists', async () => {
      const chore = makeChore();
      const completion = {
        choreId,
        date: '2026-05-04',
        completed: true,
      } as ChoreCompletion;
      choresRepo.createQueryBuilder.mockReturnValue(buildQb([chore]));
      completionsRepo.createQueryBuilder.mockReturnValue(
        buildCompQb([completion]),
      );
      const result = await service.findForDate(
        userId,
        '2026-05-04',
        SortPreference.CREATION_ORDER,
      );
      expect(result[0].completedOnDate).toBe(true);
    });

    it('returns completedOnDate: false when no completion record exists', async () => {
      choresRepo.createQueryBuilder.mockReturnValue(buildQb([makeChore()]));
      completionsRepo.createQueryBuilder.mockReturnValue(buildCompQb([]));
      const result = await service.findForDate(
        userId,
        '2026-05-04',
        SortPreference.CREATION_ORDER,
      );
      expect(result[0].completedOnDate).toBe(false);
    });

    it('returns alarmTime in ChoreWithCompletion objects', async () => {
      const chore = makeChore({ alarmTime: '09:00' });
      choresRepo.createQueryBuilder.mockReturnValue(buildQb([chore]));
      completionsRepo.createQueryBuilder.mockReturnValue(buildCompQb([]));
      const result = await service.findForDate(
        userId,
        '2026-05-04',
        SortPreference.CREATION_ORDER,
      );
      expect(result[0].alarmTime).toBe('09:00');
    });

    it('includes group chores for groups the user belongs to', async () => {
      const groupChore = makeChore({ userId: 'other-user', groupId });
      const qb = buildQb([groupChore]);
      choresRepo.createQueryBuilder.mockReturnValue(qb);
      completionsRepo.createQueryBuilder.mockReturnValue(buildCompQb([]));
      const result = await service.findForDate(
        userId,
        '2026-05-04',
        SortPreference.CREATION_ORDER,
      );
      expect(result).toHaveLength(1);
      expect(result[0].groupId).toBe(groupId);
      const whereCall = qb.where.mock.calls[0][0] as string;
      expect(whereCall).toContain('user_group');
    });
  });

  describe('create', () => {
    it('creates and returns chore for valid input', async () => {
      const chore = makeChore();
      choresRepo.create.mockReturnValue(chore);
      choresRepo.save.mockResolvedValue(chore);
      const result = await service.create(userId, {
        name: 'Laundry',
        recurringDays: ['MONDAY', 'THURSDAY'],
        // no groupId — resolveGroupId returns null
      });
      expect(result.name).toBe('Laundry');
    });

    it('throws BadRequestException for empty name', async () => {
      await expect(
        service.create(userId, { name: '   ', recurringDays: ['MONDAY'] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when no days provided', async () => {
      await expect(
        service.create(userId, { name: 'Dishes', recurringDays: [] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('strips duplicate days', async () => {
      groupsService.findOneByUser.mockResolvedValue(null);
      choresRepo.create.mockImplementation((data: Partial<Chore>) => ({
        ...makeChore(),
        ...data,
      }));
      choresRepo.save.mockImplementation((c: Chore) => Promise.resolve(c));
      const result = await service.create(userId, {
        name: 'Test',
        recurringDays: ['MONDAY', 'MONDAY', 'FRIDAY'],
      });
      expect(result.recurringDays).toHaveLength(2);
    });

    it('sets groupId when valid group provided', async () => {
      groupsService.findOneByUser.mockResolvedValue({ id: groupId });
      const chore = makeChore({ groupId });
      choresRepo.create.mockReturnValue(chore);
      choresRepo.save.mockResolvedValue(chore);
      const result = await service.create(userId, {
        name: 'Laundry',
        recurringDays: ['MONDAY'],
        groupId,
      });
      expect(result.groupId).toBe(groupId);
    });

    it('throws BadRequestException when groupId references unknown group', async () => {
      groupsService.findOneByUser.mockResolvedValue(null);
      await expect(
        service.create(userId, {
          name: 'Laundry',
          recurringDays: ['MONDAY'],
          groupId: 'bad-group',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('saves valid alarmTime on personal chore', async () => {
      const chore = makeChore({ alarmTime: '07:30' });
      choresRepo.create.mockReturnValue(chore);
      choresRepo.save.mockResolvedValue(chore);
      const result = await service.create(userId, {
        name: 'Laundry',
        recurringDays: ['MONDAY'],
        alarmTime: '07:30',
      });
      expect(result.alarmTime).toBe('07:30');
    });

    it('throws BadRequestException for invalid alarmTime format', async () => {
      await expect(
        service.create(userId, {
          name: 'Laundry',
          recurringDays: ['MONDAY'],
          alarmTime: '25:00',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for non-null alarmTime on group chore', async () => {
      groupsService.findOneByUser.mockResolvedValue({ id: groupId });
      await expect(
        service.create(userId, {
          name: 'Laundry',
          recurringDays: ['MONDAY'],
          groupId,
          alarmTime: '07:30',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('applies name change', async () => {
      const chore = makeChore();
      choresRepo.findOne.mockResolvedValue(chore);
      choresRepo.save.mockImplementation((c: Chore) => Promise.resolve(c));
      const result = await service.update(userId, choreId, {
        name: 'Laundry (delicates)',
      });
      expect(result.name).toBe('Laundry (delicates)');
    });

    it('moves chore to group when valid groupId provided', async () => {
      const chore = makeChore();
      choresRepo.findOne.mockResolvedValue(chore);
      groupsService.findOneByUser.mockResolvedValue({ id: groupId });
      choresRepo.save.mockImplementation((c: Chore) => Promise.resolve(c));
      const result = await service.update(userId, choreId, { groupId });
      expect(result.groupId).toBe(groupId);
    });

    it('moves chore to personal when groupId set to null', async () => {
      const chore = makeChore({ groupId });
      choresRepo.findOne.mockResolvedValue(chore);
      choresRepo.save.mockImplementation((c: Chore) => Promise.resolve(c));
      const result = await service.update(userId, choreId, { groupId: null });
      expect(result.groupId).toBeNull();
    });

    it('throws ForbiddenException for wrong user', async () => {
      choresRepo.findOne.mockResolvedValue(makeChore({ userId: 'other-user' }));
      await expect(
        service.update(userId, choreId, { name: 'x' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException on empty name', async () => {
      choresRepo.findOne.mockResolvedValue(makeChore());
      await expect(
        service.update(userId, choreId, { name: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException on empty days array', async () => {
      choresRepo.findOne.mockResolvedValue(makeChore());
      await expect(
        service.update(userId, choreId, { recurringDays: [] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('forces alarmTime to null when groupId changes from null to non-null', async () => {
      const chore = makeChore({ alarmTime: '08:00' });
      choresRepo.findOne.mockResolvedValue(chore);
      groupsService.findOneByUser.mockResolvedValue({ id: groupId });
      choresRepo.save.mockImplementation((c: Chore) => Promise.resolve(c));
      const result = await service.update(userId, choreId, { groupId });
      expect(result.alarmTime).toBeNull();
    });
  });

  describe('remove', () => {
    it('removes the chore for authorized user', async () => {
      choresRepo.findOne.mockResolvedValue(makeChore());
      choresRepo.remove.mockResolvedValue(undefined);
      await expect(service.remove(userId, choreId)).resolves.toBeUndefined();
      expect(choresRepo.remove).toHaveBeenCalled();
    });

    it('throws ForbiddenException for wrong user', async () => {
      choresRepo.findOne.mockResolvedValue(makeChore({ userId: 'other' }));
      await expect(service.remove(userId, choreId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws NotFoundException when chore does not exist', async () => {
      choresRepo.findOne.mockResolvedValue(null);
      await expect(service.remove(userId, choreId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
