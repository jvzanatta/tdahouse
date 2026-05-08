import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { User } from '../users/user.entity';

@Entity('chore_completions')
@Unique(['choreId', 'date'])
export class ChoreCompletion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  choreId!: string;

  @Column()
  userId!: string;

  @Column({ type: 'date' })
  date!: string; // YYYY-MM-DD

  @Column({ default: true })
  completed!: boolean;

  @UpdateDateColumn()
  recordedAt!: Date;

  @ManyToOne(() => Chore, (chore) => chore.completions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'choreId' })
  chore!: Chore;

  @ManyToOne(() => User, (user) => user.completions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;
}
