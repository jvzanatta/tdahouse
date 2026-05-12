import { UnauthorizedException } from '@nestjs/common';
import { verifyAppleToken } from './apple.strategy';

jest.mock('apple-signin-auth', () => ({
  default: { verifyIdToken: jest.fn() },
  verifyIdToken: jest.fn(),
}));

import appleSignin from 'apple-signin-auth';

describe('verifyAppleToken', () => {
  const mockVerify = appleSignin.verifyIdToken as jest.Mock;

  beforeEach(() => jest.clearAllMocks());

  it('returns parsed claims for a valid token', async () => {
    mockVerify.mockResolvedValue({
      sub: 'apple-sub-123',
      email: 'user@privaterelay.appleid.com',
    });

    const result = await verifyAppleToken('valid-token', 'com.example.app');

    expect(result).toEqual({
      sub: 'apple-sub-123',
      email: 'user@privaterelay.appleid.com',
    });
  });

  it('returns undefined email when Apple hides it', async () => {
    mockVerify.mockResolvedValue({ sub: 'apple-sub-456' });

    const result = await verifyAppleToken('valid-token', 'com.example.app');

    expect(result.sub).toBe('apple-sub-456');
    expect(result.email).toBeUndefined();
  });

  it('throws UnauthorizedException for an invalid token', async () => {
    mockVerify.mockRejectedValue(new Error('invalid token'));

    await expect(verifyAppleToken('bad-token', 'com.example.app')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
