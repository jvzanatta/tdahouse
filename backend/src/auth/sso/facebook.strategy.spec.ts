import { UnauthorizedException } from '@nestjs/common';
import { verifyFacebookToken } from './facebook.strategy';

const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('verifyFacebookToken', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns parsed claims for a valid token', async () => {
    mockFetch.mockResolvedValue({
      json: async () => ({
        id: 'fb-id-123',
        email: 'user@example.com',
        name: 'Jane Doe',
        picture: { data: { url: 'https://picture.url' } },
      }),
    });

    const result = await verifyFacebookToken('valid-token');

    expect(result).toEqual({
      id: 'fb-id-123',
      email: 'user@example.com',
      name: 'Jane Doe',
      picture: 'https://picture.url',
    });
  });

  it('throws UnauthorizedException when Graph API returns an error', async () => {
    mockFetch.mockResolvedValue({
      json: async () => ({ error: { message: 'Invalid OAuth access token' } }),
    });

    await expect(verifyFacebookToken('bad-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when fetch itself fails', async () => {
    mockFetch.mockRejectedValue(new Error('network error'));

    await expect(verifyFacebookToken('token')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
