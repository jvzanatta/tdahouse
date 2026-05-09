import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Chore } from '../chores/chore.entity';
import { UserGroup } from './user-group.entity';

@Entity('groups')
@Unique(['creatorId', 'name'])
export class Group {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  creatorId!: string;

  @Column({ type: 'varchar', length: 50 })
  name!: string;

  @Column({ type: 'int', default: 0 })
  displayOrder!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'creatorId' })
  creator!: User;

  @OneToMany(() => Chore, (chore) => chore.group)
  chores!: Chore[];

  @OneToMany(() => UserGroup, (ug) => ug.group)
  memberships!: UserGroup[];
}
