import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';
import { User } from '../users/user.entity';
import { Group } from '../groups/group.entity';
import { UserGroup } from '../groups/user-group.entity';
import { GroupInvitation } from '../invitations/group-invitation.entity';

console.log('Initializing database connection...');
console.log(
  process.env['DATABASE_URL'],
  process.env['DATABASE_USER'],
  process.env['DATABASE_PASSWORD'],
);

export const AppDataSource = new DataSource({
  type: 'postgres',
  username: process.env['DATABASE_USER'] ?? 'postgres',
  password: process.env['DATABASE_PASSWORD'] ?? 'postgres',
  host: process.env['DATABASE_HOST'] ?? 'localhost',
  port: parseInt(process.env['DATABASE_PORT'] ?? '5432', 10),
  database: process.env['DATABASE_NAME'] ?? 'tdahouse',
  entities: [User, Chore, ChoreCompletion, Group, UserGroup, GroupInvitation],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
