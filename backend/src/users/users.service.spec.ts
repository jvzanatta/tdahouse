import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { User, AuthProvider, SortPreference } from './user.entity';

const mockUser: User = {
  id: 'user-1',
  email: 'test@example.com',
  passwordHash: 'hash',
  authProvider: AuthProvider.LOCAL,
  authProviderId: null,
  displayName: null,
  avatarUrl: null,
  sortPreference: SortPreference.CREATION_ORDER,
  createdAt: new Date(),
  updatedAt: new Date(),
  chores: [],
  completions: [],
};

describe('UsersService', () => {
  let service: UsersService;

  const usersRepo = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: usersRepo },
      ],
    }).compile();
    service = module.get<UsersService>(UsersService);
  });

  describe('findById', () => {
    it('returns the user when found', async () => {
      usersRepo.findOne.mockResolvedValue(mockUser);
      const result = await service.findById('user-1');
      expect(result).toEqual(mockUser);
    });

    it('throws NotFoundException when user not found', async () => {
      usersRepo.findOne.mockResolvedValue(null);
      await expect(service.findById('no-such-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updatePreferences', () => {
    it('persists new sortPreference and returns updated profile', async () => {
      const updated = {
        ...mockUser,
        sortPreference: SortPreference.ALPHABETICAL,
      };
      usersRepo.findOne.mockResolvedValue(mockUser);
      usersRepo.save.mockResolvedValue(updated);

      const result = await service.updatePreferences('user-1', {
        sortPreference: 'ALPHABETICAL',
      });

      expect(usersRepo.save).toHaveBeenCalled();
      expect(result.sortPreference).toBe('ALPHABETICAL');
    });
  });
});
