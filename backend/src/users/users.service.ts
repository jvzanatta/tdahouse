import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, SortPreference } from './user.entity';
import type { AuthProvider, UpdatePreferencesDto, UserProfile } from '@shared/user';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updatePreferences(
    id: string,
    dto: UpdatePreferencesDto,
  ): Promise<UserProfile> {
    const user = await this.findById(id);
    user.sortPreference = dto.sortPreference as SortPreference;
    const saved = await this.usersRepo.save(user);
    return this.toProfile(saved);
  }

  toProfile(user: User): UserProfile {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      authProvider: user.authProvider as AuthProvider,
      sortPreference: user.sortPreference,
    };
  }
}
