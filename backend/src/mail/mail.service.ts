import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendInvitationEmail(
    to: string,
    inviterDisplayName: string,
    groupName: string,
    rawToken: string,
  ): Promise<void> {
    const baseUrl = process.env['APP_BASE_URL'] ?? 'http://localhost:3000';
    const acceptUrl = `${baseUrl}/invitations/${rawToken}/accept`;

    await this.mailerService.sendMail({
      to,
      subject: `${inviterDisplayName} invited you to join "${groupName}" on TDAHouse`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px 24px;background:#EFF8F7;border-radius:16px;">
          <h2 style="color:#1E8C86;margin-bottom:8px;">You've been invited!</h2>
          <p style="color:#1A2C2B;font-size:15px;line-height:1.5;">
            <strong>${inviterDisplayName}</strong> has invited you to join the group
            <strong>"${groupName}"</strong> on TDAHouse.
          </p>
          <div style="text-align:center;margin:32px 0;">
            <a href="${acceptUrl}"
               style="background:#2BA8A2;color:#fff;text-decoration:none;padding:14px 32px;border-radius:9999px;font-size:15px;font-weight:700;display:inline-block;">
              Accept Invitation
            </a>
          </div>
          <p style="color:#4A6867;font-size:13px;">
            This invitation expires in 7 days.<br>
            If you did not expect this invite, you can safely ignore this email.
          </p>
          <hr style="border:none;border-top:1px solid #d0e8e6;margin:24px 0;">
          <p style="color:#4A6867;font-size:12px;">
            Or copy this link into your browser:<br>
            <a href="${acceptUrl}" style="color:#2BA8A2;word-break:break-all;">${acceptUrl}</a>
          </p>
        </div>
      `,
      text: `${inviterDisplayName} invited you to join "${groupName}" on TDAHouse.\n\nAccept here: ${acceptUrl}\n\nThis invitation expires in 7 days.`,
    });
  }
}
