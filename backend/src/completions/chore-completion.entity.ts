import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { User } from '../users/user.entity';

@Entity('chore_completions')
export class ChoreCompletion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ nullable: true, type: 'uuid' })
  choreId!: string | null;

  @Column()
  userId!: string;

  @Column({ type: 'date' })
  date!: string; // YYYY-MM-DD

  @Column({ default: true })
  completed!: boolean;

  @Column({ nullable: true, type: 'varchar', length: 100 })
  choreName!: string | null;

  @Column({ nullable: true, type: 'varchar', length: 100 })
  completerName!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  recordedAt!: Date;

  @ManyToOne(() => Chore, (chore) => chore.completions, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'choreId' })
  chore!: Chore | null;

  @ManyToOne(() => User, (user) => user.completions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;
}
