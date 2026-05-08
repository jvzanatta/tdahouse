import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';

export enum SortPreference {
  CREATION_ORDER = 'CREATION_ORDER',
  ALPHABETICAL = 'ALPHABETICAL',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  passwordHash!: string;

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
