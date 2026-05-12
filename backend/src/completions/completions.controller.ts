import { Body, Controller, Get, Param, Put, Query, Request } from '@nestjs/common';
import { CompletionsService } from './completions.service';
import type { JwtPayload } from '../common/jwt.strategy';
import type { UpsertCompletionDto } from '@shared/completion';
import type { HistoryPage } from '@shared/history';

interface RequestWithUser {
  user: JwtPayload;
}

@Controller()
export class CompletionsController {
  constructor(private readonly completionsService: CompletionsService) {}

  @Put('chores/:id/completions/:date')
  upsert(
    @Request() req: RequestWithUser,
    @Param('id') choreId: string,
    @Param('date') date: string,
    @Body() dto: UpsertCompletionDto,
  ) {
    return this.completionsService.upsert(
      req.user.sub,
      choreId,
      date,
      dto.completed,
    );
  }

  @Get('completions/history')
  getHistory(
    @Request() req: RequestWithUser,
    @Query('cursor') cursor?: string,
    @Query('limit') limitStr?: string,
  ): Promise<HistoryPage> {
    const parsed = parseInt(limitStr ?? '20', 10);
    const limit = Math.min(Math.max(isNaN(parsed) ? 20 : parsed, 1), 50);
    return this.completionsService.getHistory(req.user.sub, cursor, limit);
  }
}
