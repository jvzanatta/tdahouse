import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';

export enum SortPreference {
  CREATION_ORDER = 'CREATION_ORDER',
  ALPHABETICAL = 'ALPHABETICAL',
}

export enum AuthProvider {
  LOCAL = 'local',
  GOOGLE = 'google',
  FACEBOOK = 'facebook',
  APPLE = 'apple',
}

@Index(['authProvider', 'authProviderId'], { unique: true, where: '"authProviderId" IS NOT NULL' })
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ nullable: true, type: 'varchar' })
  passwordHash!: string | null;

  @Column({
    type: 'enum',
    enum: AuthProvider,
    default: AuthProvider.LOCAL,
  })
  authProvider!: AuthProvider;

  @Column({ nullable: true, type: 'varchar' })
  authProviderId!: string | null;

  @Column({ nullable: true, type: 'varchar' })
  displayName!: string | null;

  @Column({ nullable: true, type: 'varchar' })
  avatarUrl!: string | null;

  @Column({
    type: 'enum',
    enum: SortPreference,
    default: SortPreference.CREATION_ORDER,
  })
  sortPreference!: SortPreference;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => Chore, (chore) => chore.user)
  chores!: Chore[];

  @OneToMany(() => ChoreCompletion, (c) => c.user)
  completions!: ChoreCompletion[];
}
