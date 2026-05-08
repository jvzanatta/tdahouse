import type { SortPreference } from './chore';

export interface UserProfile {
  id: string;
  email: string;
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

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}
