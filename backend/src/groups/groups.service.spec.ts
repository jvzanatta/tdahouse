import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { GroupsService } from './groups.service';
import { Group } from './group.entity';
import { UserGroup, GroupRole } from './user-group.entity';

const userId = 'user-1';
const groupId = 'group-1';

const makeGroup = (overrides: Partial<Group> = {}): Group => ({
  id: groupId,
  creatorId: userId,
  name: 'Casa',
  displayOrder: 0,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date(),
  creator: {} as never,
  chores: [],
  memberships: [],
  ...overrides,
});

const makeUserGroup = (overrides: Partial<UserGroup> = {}): UserGroup => ({
  id: 'ug-1',
  userId,
  groupId,
  role: GroupRole.OWNER,
  joinedAt: new Date(),
  user: { email: 'owner@example.com' } as never,
  group: makeGroup(),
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

  const userGroupRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupsService,
        { provide: getRepositoryToken(Group), useValue: groupsRepo },
        { provide: getRepositoryToken(UserGroup), useValue: userGroupRepo },
      ],
    }).compile();
    service = module.get<GroupsService>(GroupsService);
  });

  describe('findAll', () => {
    it('returns groups via user_group JOIN, ordered by displayOrder', async () => {
      const memberships = [
        makeUserGroup({ group: makeGroup({ displayOrder: 1, name: 'Trabalho' }) }),
        makeUserGroup({ group: makeGroup({ displayOrder: 0 }) }),
      ];
      userGroupRepo.find.mockResolvedValue(memberships);

      const result = await service.findAll(userId);

      expect(result[0].displayOrder).toBe(0);
      expect(result[1].displayOrder).toBe(1);
      expect(userGroupRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId } }),
      );
    });

    it('returns empty array when user has no groups', async () => {
      userGroupRepo.find.mockResolvedValue([]);
      const result = await service.findAll(userId);
      expect(result).toEqual([]);
    });
  });

  describe('assertMember', () => {
    it('resolves when caller is a member', async () => {
      userGroupRepo.findOne.mockResolvedValue(makeUserGroup());
      await expect(service.assertMember(userId, groupId)).resolves.toBeUndefined();
    });

    it('throws ForbiddenException when caller is not a member', async () => {
      userGroupRepo.findOne.mockResolvedValue(null);
      await expect(service.assertMember(userId, groupId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('create', () => {
    const buildMaxQb = (max: number | null) => ({
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ max }),
    });

    it('creates group and inserts owner user_group row', async () => {
      userGroupRepo.find.mockResolvedValue([]);
      groupsRepo.createQueryBuilder.mockReturnValue(buildMaxQb(null));
      const group = makeGroup();
      groupsRepo.create.mockReturnValue(group);
      groupsRepo.save.mockResolvedValue(group);
      const ugRow = makeUserGroup();
      userGroupRepo.create.mockReturnValue(ugRow);
      userGroupRepo.save.mockResolvedValue(ugRow);

      const result = await service.create(userId, { name: 'Casa' });

      expect(result.name).toBe('Casa');
      expect(userGroupRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ role: GroupRole.OWNER }),
      );
    });

    it('uses creatorId (not userId) when creating group', async () => {
      userGroupRepo.find.mockResolvedValue([]);
      groupsRepo.createQueryBuilder.mockReturnValue(buildMaxQb(null));
      const group = makeGroup();
      groupsRepo.create.mockReturnValue(group);
      groupsRepo.save.mockResolvedValue(group);
      userGroupRepo.create.mockReturnValue(makeUserGroup());
      userGroupRepo.save.mockResolvedValue({});

      await service.create(userId, { name: 'Casa' });

      expect(groupsRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ creatorId: userId }),
      );
    });

    it('throws ConflictException for empty name', async () => {
      await expect(service.create(userId, { name: '   ' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws ConflictException on duplicate name (DB 23505)', async () => {
      userGroupRepo.find.mockResolvedValue([]);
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

  describe('getMembers', () => {
    it('returns formatted member list with display names', async () => {
      userGroupRepo.findOne.mockResolvedValue(makeUserGroup());
      userGroupRepo.find.mockResolvedValue([
        makeUserGroup({ user: { email: 'owner@example.com' } as never }),
      ]);

      const result = await service.getMembers(userId, groupId);

      expect(result[0].displayName).toBe('owner');
      expect(result[0].role).toBe(GroupRole.OWNER);
    });

    it('throws ForbiddenException when caller is not a member', async () => {
      userGroupRepo.findOne.mockResolvedValue(null);
      await expect(service.getMembers('other', groupId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('leaveGroup', () => {
    it('removes membership for non-owner member', async () => {
      userGroupRepo.findOne.mockResolvedValue(
        makeUserGroup({ role: GroupRole.MEMBER }),
      );
      userGroupRepo.remove.mockResolvedValue(undefined);
      await expect(service.leaveGroup(userId, groupId)).resolves.toBeUndefined();
      expect(userGroupRepo.remove).toHaveBeenCalled();
    });

    it('throws ForbiddenException when owner tries to leave', async () => {
      userGroupRepo.findOne.mockResolvedValue(makeUserGroup({ role: GroupRole.OWNER }));
      await expect(service.leaveGroup(userId, groupId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws ForbiddenException when not a member', async () => {
      userGroupRepo.findOne.mockResolvedValue(null);
      await expect(service.leaveGroup(userId, groupId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
