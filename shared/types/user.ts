import type { SortPreference } from './chore';

export type AuthProvider = 'local' | 'google' | 'facebook' | 'apple';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  authProvider: AuthProvider;
  sortPreference: SortPreference;
}

export interface UpdatePreferencesDto {
  sortPreference: SortPreference;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  password: string;
}

export interface SsoLoginDto {
  token: string;
  displayName?: string;
  email?: string;
}

export interface SsoConflictError {
  message: string;
  existingProvider: AuthProvider;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}
