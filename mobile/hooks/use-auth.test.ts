import { renderHook, act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

jest.mock('../services/api', () => ({
  post: jest.fn(),
  get: jest.fn(),
  setToken: jest.fn(),
  clearToken: jest.fn(),
}));

jest.mock('../services/sso', () => ({
  signInWithGoogle: jest.fn(),
  signInWithFacebook: jest.fn(),
  signInWithApple: jest.fn(),
}));

jest.mock('../helpers/storage', () => ({
  Storage: {
    getValue: jest.fn(),
    setValue: jest.fn(),
    deleteValue: jest.fn(),
  },
}));

import { get, setToken, clearToken } from '../services/api';
import { signInWithGoogle } from '../services/sso';
import { Storage } from '../helpers/storage';
import {
  useGoogleLogin,
  useLogout,
  useValidateSession,
} from './use-auth';

const mockGet = get as jest.Mock;
const mockSetToken = setToken as jest.Mock;
const mockClearToken = clearToken as jest.Mock;
const mockSignInWithGoogle = signInWithGoogle as jest.Mock;
const mockStorage = Storage as jest.Mocked<typeof Storage>;

const mockProfile = {
  id: 'user-1',
  email: 'jane@example.com',
  displayName: 'Jane Doe',
  avatarUrl: null,
  authProvider: 'google' as const,
  sortPreference: 'CREATION_ORDER' as const,
};

const mockAuthResponse = { accessToken: 'mock-jwt', user: mockProfile };

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useGoogleLogin', () => {
  beforeEach(() => jest.clearAllMocks());

  it('stores token and user on success', async () => {
    mockSignInWithGoogle.mockResolvedValue(mockAuthResponse);
    mockSetToken.mockResolvedValue(undefined);
    mockStorage.setValue.mockResolvedValue(undefined);

    const { result } = renderHook(() => useGoogleLogin(), { wrapper: createWrapper() });

    await act(async () => { result.current.mutate(); });
    await act(async () => {});

    expect(mockSetToken).toHaveBeenCalledWith('mock-jwt');
    expect(mockStorage.setValue).toHaveBeenCalledWith(
      'auth_user',
      JSON.stringify(mockProfile),
    );
  });

  it('propagates error from SSO service', async () => {
    mockSignInWithGoogle.mockRejectedValue(new Error('Google sign-in failed'));

    const { result } = renderHook(() => useGoogleLogin(), { wrapper: createWrapper() });

    await act(async () => { result.current.mutate(); });
    await act(async () => {});

    expect(result.current.isError).toBe(true);
  });
});

describe('useLogout', () => {
  beforeEach(() => jest.clearAllMocks());

  it('clears token and user from storage', async () => {
    mockClearToken.mockResolvedValue(undefined);
    mockStorage.deleteValue.mockResolvedValue(undefined);

    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() });

    await act(async () => { result.current.mutate(); });
    await act(async () => {});

    expect(mockClearToken).toHaveBeenCalled();
    expect(mockStorage.deleteValue).toHaveBeenCalledWith('auth_user');
  });
});

describe('useValidateSession', () => {
  beforeEach(() => jest.clearAllMocks());

  it('updates query cache on successful validation', async () => {
    mockGet.mockResolvedValue(mockProfile);

    const { result } = renderHook(() => useValidateSession(), { wrapper: createWrapper() });

    await act(async () => { result.current.mutate(); });
    await act(async () => {});

    expect(mockGet).toHaveBeenCalledWith('/auth/me');
    expect(result.current.isSuccess).toBe(true);
  });

  it('clears token and user when validation returns 401', async () => {
    mockGet.mockRejectedValue(new Error('HTTP 401'));
    mockClearToken.mockResolvedValue(undefined);
    mockStorage.deleteValue.mockResolvedValue(undefined);

    const { result } = renderHook(() => useValidateSession(), { wrapper: createWrapper() });

    await act(async () => { result.current.mutate(); });
    await act(async () => {});

    expect(mockClearToken).toHaveBeenCalled();
    expect(mockStorage.deleteValue).toHaveBeenCalledWith('auth_user');
  });
});
