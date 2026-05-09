import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChoreCompletion } from './chore-completion.entity';
import { Chore } from '../chores/chore.entity';
import { UserGroup } from '../groups/user-group.entity';

@Injectable()
export class CompletionsService {
  constructor(
    @InjectRepository(ChoreCompletion)
    private readonly completionsRepo: Repository<ChoreCompletion>,
    @InjectRepository(Chore)
    private readonly choresRepo: Repository<Chore>,
    @InjectRepository(UserGroup)
    private readonly userGroupRepo: Repository<UserGroup>,
  ) {}

  async upsert(
    userId: string,
    choreId: string,
    date: string,
    completed: boolean,
  ): Promise<ChoreCompletion> {
    const chore = await this.choresRepo.findOne({ where: { id: choreId } });
    if (!chore) throw new NotFoundException('Chore not found');

    if (chore.groupId) {
      const membership = await this.userGroupRepo.findOne({
        where: { userId, groupId: chore.groupId },
      });
      if (!membership) throw new ForbiddenException();
    } else if (chore.userId !== userId) {
      throw new ForbiddenException();
    }

    const existing = await this.completionsRepo.findOne({
      where: { choreId, date },
    });

    if (existing) {
      existing.completed = completed;
      return this.completionsRepo.save(existing);
    }

    const record = this.completionsRepo.create({
      choreId,
      userId,
      date,
      completed,
    });
    return this.completionsRepo.save(record);
  }
}
