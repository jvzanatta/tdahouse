import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { In } from 'typeorm';
import { InvitationsService } from './invitations.service';
import { GroupInvitation, InviteStatus } from './group-invitation.entity';
import { UserGroup, GroupRole } from '../groups/user-group.entity';
import { Group } from '../groups/group.entity';
import { User } from '../users/user.entity';
import { MailService } from '../mail/mail.service';

const userId = 'user-1';
const groupId = 'group-1';
const email = 'invitee@example.com';

const makeUser = (id = userId, userEmail = 'owner@example.com'): User =>
  ({ id, email: userEmail } as User);

const makeGroup = (creatorId = userId): Group =>
  ({ id: groupId, creatorId, name: 'Casa' } as Group);

const makeInvitation = (overrides: Partial<GroupInvitation> = {}): GroupInvitation => ({
  id: 'inv-1',
  groupId,
  invitedByUserId: userId,
  email,
  tokenHash: 'hash',
  status: InviteStatus.PENDING,
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  createdAt: new Date(),
  updatedAt: new Date(),
  group: makeGroup() as Group,
  invitedBy: makeUser(),
  ...overrides,
});

describe('InvitationsService', () => {
  let service: InvitationsService;

  const invitationsRepo = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };
  const userGroupRepo = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const groupsRepo = { findOne: jest.fn() };
  const usersRepo = { findOne: jest.fn() };
  const mailService = { sendInvitationEmail: jest.fn().mockResolvedValue(undefined) };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        { provide: getRepositoryToken(GroupInvitation), useValue: invitationsRepo },
        { provide: getRepositoryToken(UserGroup), useValue: userGroupRepo },
        { provide: getRepositoryToken(Group), useValue: groupsRepo },
        { provide: getRepositoryToken(User), useValue: usersRepo },
        { provide: MailService, useValue: mailService },
      ],
    }).compile();
    service = module.get<InvitationsService>(InvitationsService);
  });

  describe('sendInvite', () => {
    it('creates invitation and sends email', async () => {
      usersRepo.findOne.mockResolvedValue(makeUser());
      groupsRepo.findOne.mockResolvedValue(makeGroup());
      userGroupRepo.findOne
        .mockResolvedValueOnce({ userId, groupId, role: GroupRole.OWNER })
        .mockResolvedValueOnce(null);
      const inv = makeInvitation();
      invitationsRepo.create.mockReturnValue(inv);
      invitationsRepo.save.mockResolvedValue(inv);

      const result = await service.sendInvite(userId, groupId, { email });

      expect(result).toBe(inv);
      expect(invitationsRepo.save).toHaveBeenCalled();
      expect(mailService.sendInvitationEmail).toHaveBeenCalledWith(
        email,
        'owner',
        'Casa',
        expect.any(String),
      );
    });

    it('throws BadRequestException on self-invite', async () => {
      usersRepo.findOne.mockResolvedValue(makeUser(userId, email));
      await expect(service.sendInvite(userId, groupId, { email })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws ForbiddenException when caller is not a member', async () => {
      usersRepo.findOne.mockResolvedValue(makeUser());
      groupsRepo.findOne.mockResolvedValue(makeGroup());
      userGroupRepo.findOne.mockResolvedValue(null);
      await expect(service.sendInvite(userId, groupId, { email })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws ConflictException when invitee is already a member', async () => {
      usersRepo.findOne
        .mockResolvedValueOnce(makeUser())
        .mockResolvedValueOnce(makeUser('user-2', email));
      groupsRepo.findOne.mockResolvedValue(makeGroup());
      userGroupRepo.findOne
        .mockResolvedValueOnce({ userId, groupId, role: GroupRole.OWNER })
        .mockResolvedValueOnce({ userId: 'user-2', groupId });
      await expect(service.sendInvite(userId, groupId, { email })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('acceptByToken', () => {
    it('inserts UserGroup row and marks invitation accepted', async () => {
      const inv = makeInvitation();
      invitationsRepo.findOne.mockResolvedValue(inv);
      userGroupRepo.findOne.mockResolvedValue(null);
      userGroupRepo.create.mockReturnValue({ userId: 'user-2', groupId, role: GroupRole.MEMBER });
      userGroupRepo.save.mockResolvedValue({});
      invitationsRepo.update.mockResolvedValue({});

      const result = await service.acceptByToken('rawtoken', 'user-2');

      expect(userGroupRepo.save).toHaveBeenCalled();
      expect(invitationsRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({ status: InviteStatus.PENDING }),
        { status: InviteStatus.ACCEPTED },
      );
      expect(result.groupId).toBe(groupId);
    });

    it('throws GoneException for cancelled invitation', async () => {
      invitationsRepo.findOne.mockResolvedValue(
        makeInvitation({ status: InviteStatus.CANCELLED }),
      );
      await expect(service.acceptByToken('raw', 'user-2')).rejects.toThrow(
        GoneException,
      );
    });

    it('throws GoneException for expired invitation', async () => {
      invitationsRepo.findOne.mockResolvedValue(
        makeInvitation({ expiresAt: new Date(Date.now() - 1000) }),
      );
      invitationsRepo.save.mockResolvedValue({});
      await expect(service.acceptByToken('raw', 'user-2')).rejects.toThrow(
        GoneException,
      );
    });

    it('throws NotFoundException when token not found', async () => {
      invitationsRepo.findOne.mockResolvedValue(null);
      await expect(service.acceptByToken('bad', 'user-2')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('listPending', () => {
    it('returns pending invitations for group owner', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup(userId));
      const invites = [makeInvitation()];
      invitationsRepo.find.mockResolvedValue(invites);

      const result = await service.listPending(groupId, userId);

      expect(result).toEqual(invites);
    });

    it('throws ForbiddenException when caller is not the owner', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup('other-user'));
      await expect(service.listPending(groupId, userId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('cancelInvitation', () => {
    it('sets status to cancelled', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup(userId));
      const inv = makeInvitation();
      invitationsRepo.findOne.mockResolvedValue(inv);
      invitationsRepo.save.mockResolvedValue({ ...inv, status: InviteStatus.CANCELLED });

      await service.cancelInvitation(groupId, 'inv-1', userId);

      expect(invitationsRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: InviteStatus.CANCELLED }),
      );
    });

    it('throws ConflictException when invitation is not pending', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup(userId));
      invitationsRepo.findOne.mockResolvedValue(
        makeInvitation({ status: InviteStatus.ACCEPTED }),
      );
      await expect(
        service.cancelInvitation(groupId, 'inv-1', userId),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ForbiddenException when caller is not the owner', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup('other-user'));
      await expect(
        service.cancelInvitation(groupId, 'inv-1', userId),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('resendInvitation', () => {
    it('rotates token and resends email', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup(userId));
      const inv = makeInvitation();
      invitationsRepo.findOne.mockResolvedValue(inv);
      invitationsRepo.save.mockResolvedValue(inv);
      usersRepo.findOne.mockResolvedValue(makeUser());

      await service.resendInvitation(groupId, 'inv-1', userId);

      expect(invitationsRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ groupId }),
      );
      expect(mailService.sendInvitationEmail).toHaveBeenCalled();
    });

    it('throws ConflictException when invitation is not pending', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup(userId));
      invitationsRepo.findOne.mockResolvedValue(
        makeInvitation({ status: InviteStatus.ACCEPTED }),
      );
      await expect(
        service.resendInvitation(groupId, 'inv-1', userId),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ForbiddenException when caller is not the owner', async () => {
      groupsRepo.findOne.mockResolvedValue(makeGroup('other-user'));
      await expect(
        service.resendInvitation(groupId, 'inv-1', userId),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
