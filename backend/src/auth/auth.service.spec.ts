import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User, AuthProvider, SortPreference } from '../users/user.entity';
import { InvitationsService } from '../invitations/invitations.service';

jest.mock('./sso/google.strategy', () => ({
  verifyGoogleToken: jest.fn(),
}));
jest.mock('./sso/facebook.strategy', () => ({
  verifyFacebookToken: jest.fn(),
}));
jest.mock('./sso/apple.strategy', () => ({
  verifyAppleToken: jest.fn(),
}));

import { verifyGoogleToken } from './sso/google.strategy';
import { verifyFacebookToken } from './sso/facebook.strategy';
import { verifyAppleToken } from './sso/apple.strategy';

const mockUser: User = {
  id: 'user-1',
  email: 'test@example.com',
  passwordHash: '$2b$10$hashedpassword',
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

const mockSsoUser: User = {
  ...mockUser,
  passwordHash: null,
  authProvider: AuthProvider.GOOGLE,
  authProviderId: 'google-sub-123',
  displayName: 'Jane Doe',
  avatarUrl: 'https://pic.url',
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

  describe('ssoLoginGoogle', () => {
    const mockVerifyGoogle = verifyGoogleToken as jest.Mock;

    it('creates a new user on first SSO sign-up', async () => {
      mockVerifyGoogle.mockResolvedValue({
        sub: 'google-sub-123',
        email: 'new@example.com',
        name: 'Jane Doe',
        picture: 'https://pic.url',
      });
      usersRepo.findOne.mockResolvedValue(null);
      usersRepo.create.mockReturnValue(mockSsoUser);
      usersRepo.save.mockResolvedValue(mockSsoUser);

      const result = await service.ssoLoginGoogle({ token: 'id-token' });

      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          authProvider: AuthProvider.GOOGLE,
          authProviderId: 'google-sub-123',
          passwordHash: null,
        }),
      );
      expect(result.accessToken).toBe('mock-token');
    });

    it('logs in an existing Google user', async () => {
      mockVerifyGoogle.mockResolvedValue({
        sub: 'google-sub-123',
        email: 'test@example.com',
        name: 'Jane Doe',
        picture: 'https://pic.url',
      });
      usersRepo.findOne.mockResolvedValue(mockSsoUser);
      usersRepo.save.mockResolvedValue(mockSsoUser);

      const result = await service.ssoLoginGoogle({ token: 'id-token' });

      expect(usersRepo.create).not.toHaveBeenCalled();
      expect(result.user.authProvider).toBe('google');
    });

    it('throws ConflictException when email belongs to a different provider', async () => {
      mockVerifyGoogle.mockResolvedValue({
        sub: 'google-sub-123',
        email: 'test@example.com',
        name: 'Jane Doe',
        picture: 'https://pic.url',
      });
      usersRepo.findOne.mockResolvedValue({
        ...mockSsoUser,
        authProvider: AuthProvider.FACEBOOK,
      });

      await expect(
        service.ssoLoginGoogle({ token: 'id-token' }),
      ).rejects.toThrow(ConflictException);
    });

    it('propagates UnauthorizedException from Google strategy', async () => {
      mockVerifyGoogle.mockRejectedValue(new UnauthorizedException('Invalid Google token'));

      await expect(
        service.ssoLoginGoogle({ token: 'bad-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('ssoLoginFacebook', () => {
    const mockVerifyFacebook = verifyFacebookToken as jest.Mock;

    it('creates a new user on first Facebook sign-up', async () => {
      mockVerifyFacebook.mockResolvedValue({
        id: 'fb-id-123',
        email: 'new@example.com',
        name: 'Jane Doe',
        picture: 'https://pic.url',
      });
      usersRepo.findOne.mockResolvedValue(null);
      const fbUser = { ...mockSsoUser, authProvider: AuthProvider.FACEBOOK };
      usersRepo.create.mockReturnValue(fbUser);
      usersRepo.save.mockResolvedValue(fbUser);

      const result = await service.ssoLoginFacebook({ token: 'access-token' });

      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ authProvider: AuthProvider.FACEBOOK }),
      );
      expect(result.accessToken).toBe('mock-token');
    });
  });

  describe('ssoLoginApple', () => {
    const mockVerifyApple = verifyAppleToken as jest.Mock;

    it('creates a new user using dto.email when Apple hides it', async () => {
      mockVerifyApple.mockResolvedValue({ sub: 'apple-sub-123', email: undefined });
      usersRepo.findOne.mockResolvedValue(null);
      const appleUser = { ...mockSsoUser, authProvider: AuthProvider.APPLE };
      usersRepo.create.mockReturnValue(appleUser);
      usersRepo.save.mockResolvedValue(appleUser);

      await service.ssoLoginApple({
        token: 'identity-token',
        email: 'relay@privaterelay.appleid.com',
        displayName: 'Jane Doe',
      });

      expect(usersRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'relay@privaterelay.appleid.com' }),
      );
    });
  });
});
