import { signInWithGoogle, signInWithFacebook, signInWithApple } from './sso';

jest.mock('expo-auth-session', () => ({
  makeRedirectUri: jest.fn(() => 'tdahouse://redirect'),
  fetchDiscoveryAsync: jest.fn(async () => ({})),
  AuthRequest: jest.fn().mockImplementation(() => ({
    promptAsync: jest.fn(),
  })),
  ResponseType: { IdToken: 'id_token', Token: 'token' },
}));

jest.mock('expo-apple-authentication', () => ({
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
}));

jest.mock('./api', () => ({
  post: jest.fn(),
}));

import * as AuthSession from 'expo-auth-session';
import * as AppleAuthentication from 'expo-apple-authentication';
import { post } from './api';

const mockPost = post as jest.Mock;
const mockPromptAsync = jest.fn();
const MockAuthRequest = AuthSession.AuthRequest as jest.Mock;

const mockAuthResponse = {
  accessToken: 'mock-jwt',
  user: { id: '1', email: 'test@example.com', authProvider: 'google', displayName: null, avatarUrl: null, sortPreference: 'CREATION_ORDER' },
};

describe('signInWithGoogle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    MockAuthRequest.mockImplementation(() => ({ promptAsync: mockPromptAsync }));
  });

  it('sends id_token to backend and returns AuthResponse', async () => {
    mockPromptAsync.mockResolvedValue({ type: 'success', params: { id_token: 'google-id-token' } });
    mockPost.mockResolvedValue(mockAuthResponse);

    const result = await signInWithGoogle();

    expect(mockPost).toHaveBeenCalledWith('/auth/sso/google', { token: 'google-id-token' }, false);
    expect(result).toEqual(mockAuthResponse);
  });

  it('throws when user cancels', async () => {
    mockPromptAsync.mockResolvedValue({ type: 'cancel' });

    await expect(signInWithGoogle()).rejects.toThrow('Cancelled');
  });

  it('throws when promptAsync returns error', async () => {
    mockPromptAsync.mockResolvedValue({ type: 'error' });

    await expect(signInWithGoogle()).rejects.toThrow('Google sign-in failed');
  });
});

describe('signInWithFacebook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    MockAuthRequest.mockImplementation(() => ({ promptAsync: mockPromptAsync }));
  });

  it('sends access_token to backend and returns AuthResponse', async () => {
    mockPromptAsync.mockResolvedValue({ type: 'success', params: { access_token: 'fb-token' } });
    const fbResponse = { ...mockAuthResponse, user: { ...mockAuthResponse.user, authProvider: 'facebook' } };
    mockPost.mockResolvedValue(fbResponse);

    const result = await signInWithFacebook();

    expect(mockPost).toHaveBeenCalledWith('/auth/sso/facebook', { token: 'fb-token' }, false);
    expect(result.user.authProvider).toBe('facebook');
  });

  it('throws when user cancels', async () => {
    mockPromptAsync.mockResolvedValue({ type: 'cancel' });

    await expect(signInWithFacebook()).rejects.toThrow('Cancelled');
  });
});

describe('signInWithApple', () => {
  const mockSignIn = AppleAuthentication.signInAsync as jest.Mock;

  beforeEach(() => jest.clearAllMocks());

  it('sends identity token with email and displayName to backend', async () => {
    mockSignIn.mockResolvedValue({
      identityToken: 'apple-identity-token',
      email: 'relay@privaterelay.appleid.com',
      fullName: { givenName: 'Jane', familyName: 'Doe' },
    });
    const appleResponse = { ...mockAuthResponse, user: { ...mockAuthResponse.user, authProvider: 'apple' } };
    mockPost.mockResolvedValue(appleResponse);

    const result = await signInWithApple();

    expect(mockPost).toHaveBeenCalledWith('/auth/sso/apple', {
      token: 'apple-identity-token',
      email: 'relay@privaterelay.appleid.com',
      displayName: 'Jane Doe',
    }, false);
    expect(result.user.authProvider).toBe('apple');
  });

  it('throws when no identity token is returned', async () => {
    mockSignIn.mockResolvedValue({ identityToken: null });

    await expect(signInWithApple()).rejects.toThrow('Apple sign-in failed');
  });

  it('throws when signInAsync rejects', async () => {
    mockSignIn.mockRejectedValue(new Error('user cancelled'));

    await expect(signInWithApple()).rejects.toThrow('user cancelled');
  });
});
