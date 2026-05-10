import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CompletionsService } from './completions.service';
import { ChoreCompletion } from './chore-completion.entity';
import { Chore, Weekday } from '../chores/chore.entity';
import { UserGroup, GroupRole } from '../groups/user-group.entity';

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

describe('CompletionsService', () => {
  let service: CompletionsService;

  const completionsRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const choresRepo = {
    findOne: jest.fn(),
  };
  const userGroupRepo = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompletionsService,
        {
          provide: getRepositoryToken(ChoreCompletion),
          useValue: completionsRepo,
        },
        { provide: getRepositoryToken(Chore), useValue: choresRepo },
        { provide: getRepositoryToken(UserGroup), useValue: userGroupRepo },
      ],
    }).compile();
    service = module.get<CompletionsService>(CompletionsService);
  });

  it('creates a completion record when none exists', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    completionsRepo.findOne.mockResolvedValue(null);
    const newRecord = {
      id: 'cc-1',
      choreId,
      userId,
      date,
      completed: true,
    } as ChoreCompletion;
    completionsRepo.create.mockReturnValue(newRecord);
    completionsRepo.save.mockResolvedValue(newRecord);

    const result = await service.upsert(userId, choreId, date, true);
    expect(result.completed).toBe(true);
    expect(completionsRepo.create).toHaveBeenCalled();
  });

  it('updates completed on existing record', async () => {
    choresRepo.findOne.mockResolvedValue(mockChore);
    const existing = {
      id: 'cc-1',
      choreId,
      userId,
      date,
      completed: true,
    } as ChoreCompletion;
    completionsRepo.findOne.mockResolvedValue(existing);
    completionsRepo.save.mockImplementation((r: ChoreCompletion) =>
      Promise.resolve(r),
    );

    const result = await service.upsert(userId, choreId, date, false);
    expect(result.completed).toBe(false);
  });

  it('throws ForbiddenException when chore belongs to different user', async () => {
    choresRepo.findOne.mockResolvedValue({
      ...mockChore,
      userId: 'other-user',
    });
    await expect(service.upsert(userId, choreId, date, true)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws NotFoundException when chore does not exist', async () => {
    choresRepo.findOne.mockResolvedValue(null);
    await expect(service.upsert(userId, choreId, date, true)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('allows group member to toggle a group chore', async () => {
    choresRepo.findOne.mockResolvedValue(mockGroupChore);
    userGroupRepo.findOne.mockResolvedValue({
      userId,
      groupId,
      role: GroupRole.MEMBER,
    } as UserGroup);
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
    await expect(service.upsert('stranger', choreId, date, true)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
