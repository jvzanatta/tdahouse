import { Controller, Get, Request } from '@nestjs/common';
import { ReportsService } from './reports.service';
import type { JwtPayload } from '../common/jwt.strategy';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('history')
  getHistory(@Request() req: { user: JwtPayload }) {
    return this.reportsService.getHistory(req.user.sub);
  }
}
