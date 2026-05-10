import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { Group } from '../groups/group.entity';
import { UserGroup } from '../groups/user-group.entity';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [TypeOrmModule.forFeature([Chore, ChoreCompletion, Group, UserGroup])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
