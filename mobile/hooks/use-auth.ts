import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthResponse, LoginDto, RegisterDto, UserProfile } from '@shared/user';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { clearToken, post, setToken } from '../services/api';

const USER_KEY = 'auth_user';
const USER_QUERY_KEY = ['currentUser'] as const;

async function loadUser(): Promise<UserProfile | null> {
  if (Platform.OS === 'web') {
    const raw = await AsyncStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } else {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  }
}

async function saveUser(user: UserProfile): Promise<void> {
  if (Platform.OS === 'web') {
    return AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    return SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  }
}

async function clearUser(): Promise<void> {
  if (Platform.OS === 'web') {
    return AsyncStorage.removeItem(USER_KEY);
  } else {
    return SecureStore.deleteItemAsync(USER_KEY);
  }
}

export function useCurrentUser() {
  return useQuery({
    queryKey: USER_QUERY_KEY,
    queryFn: loadUser,
    staleTime: Infinity,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: LoginDto) =>
      post<AuthResponse>('/auth/login', dto, false),
    onSuccess: async (data) => {
      await setToken(data.accessToken);      
      await saveUser(data.user);
      queryClient.setQueryData(USER_QUERY_KEY, data.user);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (dto: RegisterDto) =>
      post<AuthResponse>('/auth/register', dto, false),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await clearToken();
      await clearUser();
    },
    onSuccess: () => {
      queryClient.setQueryData(USER_QUERY_KEY, null);
      queryClient.clear();
    },
  });
}
