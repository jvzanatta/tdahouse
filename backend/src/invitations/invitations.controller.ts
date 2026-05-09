import {
  Controller,
  Get,
  Headers,
  HttpStatus,
  Param,
  Res,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { Public } from '../common/public.decorator';
import type { JwtPayload } from '../common/jwt.strategy';
import { InvitationsService } from './invitations.service';

@Controller('invitations')
export class InvitationsController {
  constructor(
    private readonly invitationsService: InvitationsService,
    private readonly jwtService: JwtService,
  ) {}

  @Public()
  @Get(':token/accept')
  async accept(
    @Param('token') rawToken: string,
    @Headers('authorization') authHeader: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    let userId: string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      try {
        const payload = this.jwtService.verify<JwtPayload>(
          authHeader.substring(7),
        );
        userId = payload.sub;
      } catch {
        // invalid/expired token — treat as unauthenticated
      }
    }

    if (!userId) {
      res
        .status(HttpStatus.FOUND)
        .redirect(`tdahouse://auth/signup?inviteToken=${rawToken}`);
      return;
    }

    const result = await this.invitationsService.acceptByToken(rawToken, userId);
    res.status(HttpStatus.OK).json(result);
  }
}
