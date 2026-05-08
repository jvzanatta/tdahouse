import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env['DATABASE_URL'],
        entities: [User, Chore, ChoreCompletion],
        synchronize: false,
        migrationsRun: true,
        migrations: [__dirname + '/../migrations/*.js'],
      }),
    }),
  ],
})
export class DatabaseModule {}
