import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';

@Module({
  imports: [
    MailerModule.forRootAsync({
      useFactory: () => ({
        transport: {
          host: process.env['MAIL_HOST'] ?? 'smtp.mailtrap.io',
          port: Number(process.env['MAIL_PORT'] ?? 587),
          secure: process.env['MAIL_SECURE'] === 'true',
          auth: {
            user: process.env['MAIL_USER'] ?? '',
            pass: process.env['MAIL_PASS'] ?? '',
          },
        },
        defaults: {
          from: process.env['MAIL_FROM'] ?? 'TDAHouse <noreply@tdahouse.app>',
        },
      }),
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
