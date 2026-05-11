import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import dotenv from 'dotenv';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { Group } from '../groups/group.entity';
import { User } from '../users/user.entity';

dotenv.config();

console.log('Initializing database connection...');
console.log(
  process.env['DATABASE_URL'],
  process.env['DATABASE_USER'],
  process.env['DATABASE_PASSWORD'],
);

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        username: process.env['DATABASE_USER'] ?? 'postgres',
        password: process.env['DATABASE_PASSWORD'] ?? 'postgres',
        host: process.env['DATABASE_HOST'] ?? 'localhost',
        port: parseInt(process.env['DATABASE_PORT'] ?? '5432', 10),
        database: process.env['DATABASE_NAME'] ?? 'tdahouse',
        entities: [User, Chore, ChoreCompletion, Group],
        synchronize: false,
        migrationsRun: true,
        migrations: [__dirname + '/../migrations/*.js'],
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
