import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Group } from './group.entity';
import { UserGroup } from './user-group.entity';
import { GroupsService } from './groups.service';
import { GroupsController } from './groups.controller';
import { InvitationsModule } from '../invitations/invitations.module';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Group, UserGroup]),
    InvitationsModule,
    MailModule,
  ],
  providers: [GroupsService],
  controllers: [GroupsController],
  exports: [GroupsService],
})
export class GroupsModule {}
