import * as AuthSession from 'expo-auth-session';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import { post } from './api';
import type { AuthResponse, SsoLoginDto } from '@shared/user';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID = process.env['EXPO_PUBLIC_GOOGLE_CLIENT_ID'] ?? '';
const FACEBOOK_APP_ID = process.env['EXPO_PUBLIC_FACEBOOK_APP_ID'] ?? '';

export async function signInWithGoogle(): Promise<AuthResponse> {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'tdahouse' });
  const discovery = await AuthSession.fetchDiscoveryAsync(
    'https://accounts.google.com',
  );
  const request = new AuthSession.AuthRequest({
    clientId: GOOGLE_CLIENT_ID,
    scopes: ['openid', 'profile', 'email'],
    redirectUri,
    responseType: AuthSession.ResponseType.IdToken,
    extraParams: { nonce: Math.random().toString(36).slice(2) },
  });
  const result = await request.promptAsync(discovery);
  if (result.type !== 'success' || !result.params['id_token']) {
    throw new Error(result.type === 'cancel' ? 'Cancelled' : 'Google sign-in failed');
  }
  const dto: SsoLoginDto = { token: result.params['id_token'] };
  return post<AuthResponse>('/auth/sso/google', dto, false);
}

export async function signInWithFacebook(): Promise<AuthResponse> {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'tdahouse' });
  const discovery: AuthSession.DiscoveryDocument = {
    authorizationEndpoint: 'https://www.facebook.com/v19.0/dialog/oauth',
    tokenEndpoint: 'https://graph.facebook.com/v19.0/oauth/access_token',
  };
  const request = new AuthSession.AuthRequest({
    clientId: FACEBOOK_APP_ID,
    scopes: ['public_profile', 'email'],
    redirectUri,
    responseType: AuthSession.ResponseType.Token,
  });
  const result = await request.promptAsync(discovery);
  if (result.type !== 'success' || !result.params['access_token']) {
    throw new Error(result.type === 'cancel' ? 'Cancelled' : 'Facebook sign-in failed');
  }
  const dto: SsoLoginDto = { token: result.params['access_token'] };
  return post<AuthResponse>('/auth/sso/facebook', dto, false);
}

export async function signInWithApple(): Promise<AuthResponse> {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });
  if (!credential.identityToken) {
    throw new Error('Apple sign-in failed: no identity token');
  }
  const displayName =
    credential.fullName?.givenName && credential.fullName?.familyName
      ? `${credential.fullName.givenName} ${credential.fullName.familyName}`
      : credential.fullName?.givenName ?? undefined;

  const dto: SsoLoginDto = {
    token: credential.identityToken,
    email: credential.email ?? undefined,
    displayName,
  };
  return post<AuthResponse>('/auth/sso/apple', dto, false);
}
