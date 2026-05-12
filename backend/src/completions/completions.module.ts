import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompletionsService } from './completions.service';
import { CompletionsController } from './completions.controller';
import { ChoreCompletion } from './chore-completion.entity';
import { Chore } from '../chores/chore.entity';
import { UserGroup } from '../groups/user-group.entity';
import { User } from '../users/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ChoreCompletion, Chore, UserGroup, User])],
  providers: [CompletionsService],
  controllers: [CompletionsController],
})
export class CompletionsModule {}
