import { UnauthorizedException } from '@nestjs/common';

export interface FacebookClaims {
  id: string;
  email: string;
  name: string;
  picture: string;
}

interface FacebookMeResponse {
  id?: string;
  email?: string;
  name?: string;
  picture?: { data?: { url?: string } };
  error?: { message?: string };
}

export async function verifyFacebookToken(
  token: string,
): Promise<FacebookClaims> {
  const url = `https://graph.facebook.com/me?access_token=${encodeURIComponent(token)}&fields=id,email,name,picture`;
  let data: FacebookMeResponse;
  try {
    const res = await fetch(url);
    data = (await res.json()) as FacebookMeResponse;
  } catch {
    throw new UnauthorizedException('Facebook token verification failed');
  }
  if (data.error ?? !data.id) {
    throw new UnauthorizedException('Invalid Facebook token');
  }
  return {
    id: data.id ?? '',
    email: data.email ?? '',
    name: data.name ?? '',
    picture: data.picture?.data?.url ?? '',
  };
}
