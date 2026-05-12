import type {
  AuthResponse,
  LoginDto,
  RegisterDto,
  UserProfile,
} from "@shared/user";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Storage } from "../helpers/storage";
import { clearToken, get, post, setToken } from "../services/api";
import {
  signInWithApple,
  signInWithFacebook,
  signInWithGoogle,
} from "../services/sso";

const USER_KEY = "auth_user";
const USER_QUERY_KEY = ["currentUser"] as const;

async function loadUser(): Promise<UserProfile | null> {
  const raw = await Storage.getValue(USER_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as UserProfile;
}

async function saveUser(user: UserProfile): Promise<void> {
  return Storage.setValue(USER_KEY, JSON.stringify(user));
}

async function clearUser(): Promise<void> {
  return Storage.deleteValue(USER_KEY);
}

export function useCurrentUser() {
  return useQuery({
    queryKey: USER_QUERY_KEY,
    queryFn: loadUser,
    staleTime: Infinity,
  });
}

function useHandleAuthSuccess() {
  const queryClient = useQueryClient();
  return async (data: AuthResponse) => {
    await setToken(data.accessToken);
    await saveUser(data.user);
    queryClient.setQueryData(USER_QUERY_KEY, data.user);
  };
}

export function useLogin() {
  const handleSuccess = useHandleAuthSuccess();
  return useMutation({
    mutationFn: (dto: LoginDto) =>
      post<AuthResponse>("/auth/login", dto, false),
    onSuccess: handleSuccess,
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (dto: RegisterDto) =>
      post<AuthResponse>("/auth/register", dto, false),
  });
}

export function useGoogleLogin() {
  const handleSuccess = useHandleAuthSuccess();
  return useMutation({
    mutationFn: signInWithGoogle,
    onSuccess: handleSuccess,
  });
}

export function useFacebookLogin() {
  const handleSuccess = useHandleAuthSuccess();
  return useMutation({
    mutationFn: signInWithFacebook,
    onSuccess: handleSuccess,
  });
}

export function useAppleLogin() {
  const handleSuccess = useHandleAuthSuccess();
  return useMutation({
    mutationFn: signInWithApple,
    onSuccess: handleSuccess,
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

export function useValidateSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => get<UserProfile>("/auth/me"),
    onSuccess: (profile) => {
      queryClient.setQueryData(USER_QUERY_KEY, profile);
    },
    onError: async () => {
      await clearToken();
      await clearUser();
      queryClient.setQueryData(USER_QUERY_KEY, null);
      queryClient.clear();
    },
  });
}
