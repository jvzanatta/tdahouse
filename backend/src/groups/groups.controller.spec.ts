import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';
import { InvitationsService } from '../invitations/invitations.service';
import { Group } from './group.entity';

const userId = 'user-1';
const groupId = 'group-1';
const jwtReq = { user: { sub: userId, email: 'u@test.com' } };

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

describe('GroupsController', () => {
  let controller: GroupsController;

  const groupsService = {
    findAll: jest.fn(),
    create: jest.fn(),
    rename: jest.fn(),
    remove: jest.fn(),
  };
  const invitationsService = {
    sendInvite: jest.fn(),
    listPending: jest.fn(),
    cancelInvitation: jest.fn(),
    resendInvitation: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GroupsController],
      providers: [
        { provide: GroupsService, useValue: groupsService },
        { provide: InvitationsService, useValue: invitationsService },
      ],
    }).compile();
    controller = module.get<GroupsController>(GroupsController);
  });

  describe('GET /groups (findAll)', () => {
    it('returns the list of groups for the user', async () => {
      groupsService.findAll.mockResolvedValue([makeGroup()]);
      const result = await controller.findAll(jwtReq);
      expect(result).toHaveLength(1);
      expect(groupsService.findAll).toHaveBeenCalledWith(userId);
    });

    it('returns empty array when user has no groups', async () => {
      groupsService.findAll.mockResolvedValue([]);
      const result = await controller.findAll(jwtReq);
      expect(result).toEqual([]);
    });
  });

  describe('POST /groups (create)', () => {
    it('creates and returns a group', async () => {
      const group = makeGroup();
      groupsService.create.mockResolvedValue(group);
      const result = await controller.create(jwtReq, { name: 'Casa' });
      expect(result.name).toBe('Casa');
      expect(groupsService.create).toHaveBeenCalledWith(userId, { name: 'Casa' });
    });

    it('propagates ConflictException on duplicate name', async () => {
      groupsService.create.mockRejectedValue(
        new ConflictException('A group named "Casa" already exists.'),
      );
      await expect(
        controller.create(jwtReq, { name: 'Casa' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('PATCH /groups/:id (rename)', () => {
    it('renames and returns the updated group', async () => {
      const updated = makeGroup({ name: 'Casa Nova' });
      groupsService.rename.mockResolvedValue(updated);
      const result = await controller.rename(jwtReq, groupId, { name: 'Casa Nova' });
      expect(result.name).toBe('Casa Nova');
    });

    it('propagates NotFoundException when group not found', async () => {
      groupsService.rename.mockRejectedValue(new NotFoundException('Group not found'));
      await expect(
        controller.rename(jwtReq, 'bad-id', { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('propagates ConflictException on duplicate name', async () => {
      groupsService.rename.mockRejectedValue(
        new ConflictException('A group named "Trabalho" already exists.'),
      );
      await expect(
        controller.rename(jwtReq, groupId, { name: 'Trabalho' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('DELETE /groups/:id (remove)', () => {
    it('removes the group successfully', async () => {
      groupsService.remove.mockResolvedValue(undefined);
      await expect(controller.remove(jwtReq, groupId)).resolves.toBeUndefined();
      expect(groupsService.remove).toHaveBeenCalledWith(userId, groupId);
    });

    it('propagates NotFoundException when group not found', async () => {
      groupsService.remove.mockRejectedValue(new NotFoundException('Group not found'));
      await expect(
        controller.remove(jwtReq, 'bad-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
