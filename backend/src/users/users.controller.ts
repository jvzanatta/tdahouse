import { Body, Controller, Get, Patch, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import type { JwtPayload } from '../common/jwt.strategy';
import type { UpdatePreferencesDto } from '@shared/user';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@Request() req: { user: JwtPayload }) {
    const user = await this.usersService.findById(req.user.sub);
    return this.usersService.toProfile(user);
  }

  @Patch('me')
  updateMe(
    @Request() req: { user: JwtPayload },
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.usersService.updatePreferences(req.user.sub, dto);
  }
}
