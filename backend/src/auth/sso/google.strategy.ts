import { OAuth2Client } from 'google-auth-library';
import { UnauthorizedException } from '@nestjs/common';

export interface GoogleClaims {
  sub: string;
  email: string;
  name: string;
  picture: string;
}

export async function verifyGoogleToken(
  token: string,
  clientId: string,
): Promise<GoogleClaims> {
  const client = new OAuth2Client(clientId);
  let ticket;
  try {
    ticket = await client.verifyIdToken({ idToken: token, audience: clientId });
  } catch {
    throw new UnauthorizedException('Invalid Google token');
  }
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email) {
    throw new UnauthorizedException('Invalid Google token');
  }
  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name ?? '',
    picture: payload.picture ?? '',
  };
}
