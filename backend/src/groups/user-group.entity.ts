import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Group } from './group.entity';

export enum GroupRole {
  OWNER = 'owner',
  MEMBER = 'member',
}

@Entity('user_group')
@Unique(['userId', 'groupId'])
export class UserGroup {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @Column()
  groupId!: string;

  @Column({ type: 'enum', enum: GroupRole, default: GroupRole.MEMBER })
  role!: GroupRole;

  @CreateDateColumn()
  joinedAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group!: Group;
}
