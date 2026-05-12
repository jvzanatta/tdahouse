import appleSignin from 'apple-signin-auth';
import { UnauthorizedException } from '@nestjs/common';

export interface AppleClaims {
  sub: string;
  email: string | undefined;
}

export async function verifyAppleToken(
  token: string,
  bundleId: string,
): Promise<AppleClaims> {
  let payload: { sub?: string; email?: string };
  try {
    payload = (await appleSignin.verifyIdToken(token, {
      audience: bundleId,
      ignoreExpiration: false,
    })) as { sub?: string; email?: string };
  } catch {
    throw new UnauthorizedException('Invalid Apple identity token');
  }
  if (!payload.sub) {
    throw new UnauthorizedException('Invalid Apple identity token');
  }
  return { sub: payload.sub, email: payload.email };
}
