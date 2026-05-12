import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { Public } from '../common/public.decorator';
import { UsersService } from '../users/users.service';
import type { LoginDto, RegisterDto, SsoLoginDto } from '@shared/user';

interface RequestWithUser {
  user: { sub: string; email: string };
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('sso/google')
  @HttpCode(HttpStatus.OK)
  ssoGoogle(@Body() dto: SsoLoginDto) {
    return this.authService.ssoLoginGoogle(dto);
  }

  @Public()
  @Post('sso/facebook')
  @HttpCode(HttpStatus.OK)
  ssoFacebook(@Body() dto: SsoLoginDto) {
    return this.authService.ssoLoginFacebook(dto);
  }

  @Public()
  @Post('sso/apple')
  @HttpCode(HttpStatus.OK)
  ssoApple(@Body() dto: SsoLoginDto) {
    return this.authService.ssoLoginApple(dto);
  }

  @Get('me')
  async me(@Request() req: RequestWithUser) {
    return this.usersService.toProfile(
      await this.usersService.findById(req.user.sub),
    );
  }
}
