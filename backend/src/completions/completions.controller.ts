import { Body, Controller, Param, Put, Request } from '@nestjs/common';
import { CompletionsService } from './completions.service';
import type { JwtPayload } from '../common/jwt.strategy';
import type { UpsertCompletionDto } from '@shared/completion';

@Controller('chores')
export class CompletionsController {
  constructor(private readonly completionsService: CompletionsService) {}

  @Put(':id/completions/:date')
  upsert(
    @Request() req: { user: JwtPayload },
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
}
