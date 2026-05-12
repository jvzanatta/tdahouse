import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, AuthProvider } from '../users/user.entity';
import { InvitationsService } from '../invitations/invitations.service';
import { verifyGoogleToken } from './sso/google.strategy';
import { verifyFacebookToken } from './sso/facebook.strategy';
import { verifyAppleToken } from './sso/apple.strategy';
import type {
  AuthProvider as AuthProviderType,
  AuthResponse,
  LoginDto,
  RegisterDto,
  SsoLoginDto,
  UserProfile,
} from '@shared/user';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly invitationsService: InvitationsService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existing = await this.usersRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.usersRepo.create({
      email: dto.email.toLowerCase(),
      passwordHash,
      authProvider: AuthProvider.LOCAL,
    });
    const saved = await this.usersRepo.save(user);

    await this.invitationsService.autoAcceptForEmail(saved.email, saved.id);

    return this.buildAuthResponse(saved);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match =
      user.passwordHash !== null &&
      (await bcrypt.compare(dto.password, user.passwordHash));
    if (!match) throw new UnauthorizedException('Invalid credentials');

    return this.buildAuthResponse(user);
  }

  async ssoLoginGoogle(dto: SsoLoginDto): Promise<AuthResponse> {
    const clientId = process.env['GOOGLE_CLIENT_ID'] ?? '';
    const claims = await verifyGoogleToken(dto.token, clientId);
    return this.ssoLogin({
      provider: AuthProvider.GOOGLE,
      providerId: claims.sub,
      email: claims.email,
      displayName: claims.name,
      avatarUrl: claims.picture,
    });
  }

  async ssoLoginFacebook(dto: SsoLoginDto): Promise<AuthResponse> {
    const claims = await verifyFacebookToken(dto.token);
    return this.ssoLogin({
      provider: AuthProvider.FACEBOOK,
      providerId: claims.id,
      email: claims.email,
      displayName: claims.name,
      avatarUrl: claims.picture,
    });
  }

  async ssoLoginApple(dto: SsoLoginDto): Promise<AuthResponse> {
    const bundleId = process.env['APPLE_BUNDLE_ID'] ?? '';
    const claims = await verifyAppleToken(dto.token, bundleId);
    const email = claims.email ?? dto.email ?? '';
    return this.ssoLogin({
      provider: AuthProvider.APPLE,
      providerId: claims.sub,
      email,
      displayName: dto.displayName ?? null,
      avatarUrl: null,
    });
  }

  private async ssoLogin(params: {
    provider: AuthProvider;
    providerId: string;
    email: string;
    displayName: string | null;
    avatarUrl: string | null;
  }): Promise<AuthResponse> {
    const { provider, providerId, email, displayName, avatarUrl } = params;

    const existingByEmail = await this.usersRepo.findOne({
      where: { email: email.toLowerCase() },
    });

    if (existingByEmail) {
      if (existingByEmail.authProvider !== provider) {
        throw new ConflictException({
          message: `Account already registered via ${existingByEmail.authProvider}`,
          existingProvider: existingByEmail.authProvider,
        });
      }
      existingByEmail.displayName = displayName ?? existingByEmail.displayName;
      existingByEmail.avatarUrl = avatarUrl ?? existingByEmail.avatarUrl;
      const saved = await this.usersRepo.save(existingByEmail);
      return this.buildAuthResponse(saved);
    }

    const user = this.usersRepo.create({
      email: email.toLowerCase(),
      passwordHash: null,
      authProvider: provider,
      authProviderId: providerId,
      displayName,
      avatarUrl,
    });
    const saved = await this.usersRepo.save(user);
    await this.invitationsService.autoAcceptForEmail(saved.email, saved.id);
    return this.buildAuthResponse(saved);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload);
    const profile: UserProfile = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      authProvider: user.authProvider as AuthProviderType,
      sortPreference: user.sortPreference,
    };
    return { accessToken, user: profile };
  }
}
