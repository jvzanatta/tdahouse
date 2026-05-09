import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User, SortPreference } from '../users/user.entity';
import { InvitationsService } from '../invitations/invitations.service';

const mockUser: User = {
  id: 'user-1',
  email: 'test@example.com',
  passwordHash: '$2b$10$hashedpassword',
  sortPreference: SortPreference.CREATION_ORDER,
  createdAt: new Date(),
  updatedAt: new Date(),
  chores: [],
  completions: [],
};

describe('AuthService', () => {
  let service: AuthService;

  const usersRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const jwtService = { sign: jest.fn().mockReturnValue('mock-token') };
  const invitationsService = {
    autoAcceptForEmail: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: usersRepo },
        { provide: JwtService, useValue: jwtService },
        { provide: InvitationsService, useValue: invitationsService },
      ],
    }).compile();
    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('creates user with hashed password and returns JWT', async () => {
      usersRepo.findOne.mockResolvedValue(null);
      usersRepo.create.mockReturnValue(mockUser);
      usersRepo.save.mockResolvedValue(mockUser);

      const result = await service.register({
        email: 'Test@Example.com',
        password: 'password123',
      });

      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'test@example.com',
          passwordHash: expect.stringMatching(/^\$2b\$/),
        }),
      );
      expect(result.accessToken).toBe('mock-token');
      expect(result.user.email).toBe(mockUser.email);
    });

    it('does not store plain-text password', async () => {
      usersRepo.findOne.mockResolvedValue(null);
      usersRepo.create.mockReturnValue(mockUser);
      usersRepo.save.mockResolvedValue(mockUser);

      const plainPassword = 'password123';
      await service.register({ email: 'test@example.com', password: plainPassword });

      const createArg = usersRepo.create.mock.calls[0][0] as { passwordHash: string };
      expect(createArg.passwordHash).not.toBe(plainPassword);
      expect(await bcrypt.compare(plainPassword, createArg.passwordHash)).toBe(true);
    });

    it('throws ConflictException on duplicate email', async () => {
      usersRepo.findOne.mockResolvedValue(mockUser);
      await expect(
        service.register({ email: 'test@example.com', password: 'pass' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns JWT for valid credentials', async () => {
      const hash = await bcrypt.hash('password123', 10);
      usersRepo.findOne.mockResolvedValue({ ...mockUser, passwordHash: hash });

      const result = await service.login({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(result.accessToken).toBe('mock-token');
    });

    it('throws UnauthorizedException for unknown email', async () => {
      usersRepo.findOne.mockResolvedValue(null);
      await expect(
        service.login({ email: 'unknown@example.com', password: 'pass' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      usersRepo.findOne.mockResolvedValue(mockUser);
      await expect(
        service.login({ email: 'test@example.com', password: 'wrongpass' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
