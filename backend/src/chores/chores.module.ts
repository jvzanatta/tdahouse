import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChoresService } from './chores.service';
import { ChoresController } from './chores.controller';
import { Chore } from './chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([Chore, ChoreCompletion]), UsersModule],
  providers: [ChoresService],
  controllers: [ChoresController],
  exports: [ChoresService],
})
export class ChoresModule {}
