import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../users/user.entity';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url:
    process.env['DATABASE_URL'] ??
    'postgresql://postgres:postgres@localhost:5432/tdahouse',
  entities: [User, Chore, ChoreCompletion],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
