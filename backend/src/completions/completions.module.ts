import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompletionsService } from './completions.service';
import { CompletionsController } from './completions.controller';
import { ChoreCompletion } from './chore-completion.entity';
import { Chore } from '../chores/chore.entity';
import { UserGroup } from '../groups/user-group.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ChoreCompletion, Chore, UserGroup])],
  providers: [CompletionsService],
  controllers: [CompletionsController],
})
export class CompletionsModule {}
