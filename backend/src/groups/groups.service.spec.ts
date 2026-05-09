import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { GroupsService } from './groups.service';
import { Group } from './group.entity';

const userId = 'user-1';
const groupId = 'group-1';

const makeGroup = (overrides: Partial<Group> = {}): Group => ({
  id: groupId,
  userId,
  name: 'Casa',
  displayOrder: 0,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date(),
  user: {} as never,
  chores: [],
  ...overrides,
});

describe('GroupsService', () => {
  let service: GroupsService;

  const groupsRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupsService,
        { provide: getRepositoryToken(Group), useValue: groupsRepo },
      ],
    }).compile();
    service = module.get<GroupsService>(GroupsService);
  });

  describe('findAll', () => {
    it('returns groups ordered by displayOrder', async () => {
      const groups = [makeGroup({ displayOrder: 0 }), makeGroup({ id: 'g2', displayOrder: 1, name: 'Trabalho' })];
      groupsRepo.find.mockResolvedValue(groups);
      const result = await service.findAll(userId);
      expect(result).toHaveLength(2);
      expect(groupsRepo.find).toHaveBeenCalledWith({
        where: { userId },
        order: { displayOrder: 'ASC' },
      });
    });

    it('returns empty array when user has no groups', async () => {
      groupsRepo.find.mockResolvedValue([]);
      const result = await service.findAll(userId);
      expect(result).toEqual([]);
    });
  });

  describe('findOneByUser', () => {
    it('returns the group if owned by user', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup());
      const result = await service.findOneByUser(userId, groupId);
      expect(result).not.toBeNull();
    });

    it('returns null if not found', async () => {
      groupsRepo.findOne.mockResolvedValue(null);
      const result = await service.findOneByUser(userId, 'bad-id');
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    const buildMaxQb = (max: number | null) => ({
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ max }),
    });

    it('creates group with displayOrder 0 for first group', async () => {
      groupsRepo.createQueryBuilder.mockReturnValue(buildMaxQb(null));
      const group = makeGroup();
      groupsRepo.create.mockReturnValue(group);
      groupsRepo.save.mockResolvedValue(group);
      const result = await service.create(userId, { name: 'Casa' });
      expect(groupsRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ displayOrder: 0 }),
      );
      expect(result.name).toBe('Casa');
    });

    it('assigns displayOrder as MAX + 1', async () => {
      groupsRepo.createQueryBuilder.mockReturnValue(buildMaxQb(2));
      const group = makeGroup({ displayOrder: 3 });
      groupsRepo.create.mockReturnValue(group);
      groupsRepo.save.mockResolvedValue(group);
      await service.create(userId, { name: 'Familia' });
      expect(groupsRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ displayOrder: 3 }),
      );
    });

    it('throws ConflictException for empty name', async () => {
      await expect(service.create(userId, { name: '   ' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws ConflictException on duplicate name (DB 23505)', async () => {
      groupsRepo.createQueryBuilder.mockReturnValue(buildMaxQb(0));
      groupsRepo.create.mockReturnValue(makeGroup());
      const dbError = new QueryFailedError('', [], new Error());
      (dbError as unknown as { code: string }).code = '23505';
      groupsRepo.save.mockRejectedValue(dbError);
      await expect(service.create(userId, { name: 'Casa' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('rename', () => {
    it('updates the group name', async () => {
      const group = makeGroup();
      groupsRepo.findOne.mockResolvedValue(group);
      groupsRepo.save.mockImplementation((g: Group) => Promise.resolve(g));
      const result = await service.rename(userId, groupId, { name: 'Casa Nova' });
      expect(result.name).toBe('Casa Nova');
    });

    it('throws NotFoundException when group not found', async () => {
      groupsRepo.findOne.mockResolvedValue(null);
      await expect(
        service.rename(userId, 'bad-id', { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException on duplicate name', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup());
      const dbError = new QueryFailedError('', [], new Error());
      (dbError as unknown as { code: string }).code = '23505';
      groupsRepo.save.mockRejectedValue(dbError);
      await expect(
        service.rename(userId, groupId, { name: 'Trabalho' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('removes the group for authorized user', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup());
      groupsRepo.remove.mockResolvedValue(undefined);
      await expect(service.remove(userId, groupId)).resolves.toBeUndefined();
      expect(groupsRepo.remove).toHaveBeenCalled();
    });

    it('throws NotFoundException when group does not exist', async () => {
      groupsRepo.findOne.mockResolvedValue(null);
      await expect(service.remove(userId, groupId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
