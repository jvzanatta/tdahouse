import { UnauthorizedException } from '@nestjs/common';
import { verifyGoogleToken } from './google.strategy';

jest.mock('google-auth-library', () => ({
  OAuth2Client: jest.fn().mockImplementation(() => ({
    verifyIdToken: jest.fn(),
  })),
}));

import { OAuth2Client } from 'google-auth-library';

describe('verifyGoogleToken', () => {
  const mockVerifyIdToken = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (OAuth2Client as unknown as jest.Mock).mockImplementation(() => ({
      verifyIdToken: mockVerifyIdToken,
    }));
  });

  it('returns parsed claims for a valid token', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-123',
        email: 'user@example.com',
        name: 'Jane Doe',
        picture: 'https://picture.url',
      }),
    });

    const result = await verifyGoogleToken('valid-token', 'client-id');

    expect(result).toEqual({
      sub: 'google-sub-123',
      email: 'user@example.com',
      name: 'Jane Doe',
      picture: 'https://picture.url',
    });
  });

  it('throws UnauthorizedException for an invalid token', async () => {
    mockVerifyIdToken.mockRejectedValue(new Error('invalid token'));

    await expect(verifyGoogleToken('bad-token', 'client-id')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when payload has no sub', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'user@example.com' }),
    });

    await expect(verifyGoogleToken('token', 'client-id')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
