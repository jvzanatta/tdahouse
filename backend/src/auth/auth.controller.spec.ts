import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { AuthProvider, SortPreference } from '../users/user.entity';
import type { AuthResponse, UserProfile } from '@shared/user';

const mockProfile: UserProfile = {
  id: 'user-1',
  email: 'jane@example.com',
  displayName: 'Jane Doe',
  avatarUrl: 'https://pic.url',
  authProvider: 'google',
  sortPreference: SortPreference.CREATION_ORDER,
};

const mockAuthResponse: AuthResponse = {
  accessToken: 'mock-jwt',
  user: mockProfile,
};

describe('AuthController — SSO endpoints', () => {
  let controller: AuthController;

  const authService = {
    register: jest.fn(),
    login: jest.fn(),
    ssoLoginGoogle: jest.fn(),
    ssoLoginFacebook: jest.fn(),
    ssoLoginApple: jest.fn(),
  };

  const usersService = {
    findById: jest.fn(),
    toProfile: jest.fn().mockReturnValue(mockProfile),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();
    controller = module.get<AuthController>(AuthController);
  });

  describe('POST /auth/sso/google', () => {
    it('returns AuthResponse for a new or existing user', async () => {
      authService.ssoLoginGoogle.mockResolvedValue(mockAuthResponse);

      const result = await controller.ssoGoogle({ token: 'id-token' });

      expect(result).toEqual(mockAuthResponse);
      expect(authService.ssoLoginGoogle).toHaveBeenCalledWith({ token: 'id-token' });
    });

    it('propagates UnauthorizedException for invalid token', async () => {
      authService.ssoLoginGoogle.mockRejectedValue(
        new UnauthorizedException('Invalid Google token'),
      );
      await expect(controller.ssoGoogle({ token: 'bad' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('propagates ConflictException for cross-provider conflict', async () => {
      authService.ssoLoginGoogle.mockRejectedValue(
        new ConflictException({
          message: 'Account already registered via facebook',
          existingProvider: AuthProvider.FACEBOOK,
        }),
      );
      await expect(controller.ssoGoogle({ token: 'tok' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('POST /auth/sso/facebook', () => {
    it('returns AuthResponse for a new or existing user', async () => {
      const fbResponse = {
        ...mockAuthResponse,
        user: { ...mockProfile, authProvider: 'facebook' as const },
      };
      authService.ssoLoginFacebook.mockResolvedValue(fbResponse);

      const result = await controller.ssoFacebook({ token: 'access-token' });

      expect(result.user.authProvider).toBe('facebook');
    });

    it('propagates UnauthorizedException for invalid token', async () => {
      authService.ssoLoginFacebook.mockRejectedValue(
        new UnauthorizedException('Invalid Facebook token'),
      );
      await expect(controller.ssoFacebook({ token: 'bad' })).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('POST /auth/sso/apple', () => {
    it('returns AuthResponse for a new or existing user', async () => {
      const appleResponse = {
        ...mockAuthResponse,
        user: { ...mockProfile, authProvider: 'apple' as const },
      };
      authService.ssoLoginApple.mockResolvedValue(appleResponse);

      const result = await controller.ssoApple({
        token: 'identity-token',
        email: 'relay@privaterelay.appleid.com',
        displayName: 'Jane Doe',
      });

      expect(result.user.authProvider).toBe('apple');
    });

    it('propagates UnauthorizedException for invalid token', async () => {
      authService.ssoLoginApple.mockRejectedValue(
        new UnauthorizedException('Invalid Apple identity token'),
      );
      await expect(
        controller.ssoApple({ token: 'bad' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('GET /auth/me', () => {
    it('returns the current user profile for a valid JWT', async () => {
      usersService.findById.mockResolvedValue({ id: 'user-1' });

      const result = await controller.me({ user: { sub: 'user-1', email: 'jane@example.com' } });

      expect(usersService.findById).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockProfile);
    });
  });
});
