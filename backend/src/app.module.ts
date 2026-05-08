import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ChoresModule } from './chores/chores.module';
import { CompletionsModule } from './completions/completions.module';
import { JwtAuthGuard } from './common/jwt-auth.guard';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    UsersModule,
    ChoresModule,
    CompletionsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
