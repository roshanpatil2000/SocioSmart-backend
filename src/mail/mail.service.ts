import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';

export type MailCategory =
  | 'demo-admin-notification'
  | 'demo-requester-confirmation'
  | 'billing'
  | 'security'
  | 'notification'
  | 'system';

export interface DemoLeadEmailPayload {
  id: number;
  contactPerson: string;
  societyName: string;
  phone: string;
  email: string;
  city: string | null;
  unitsCount: number;
  message: string | null;
}

/**
 * Lightweight SMTP mailer configured for Mailtrap via environment variables.
 * Gracefully logs and skips sending when SMTP credentials are not configured.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT ?? 2525);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        auth: { user, pass },
      });
    } else {
      this.logger.warn(
        'SMTP credentials not configured; outgoing emails will be skipped.',
      );
    }
  }

  private getFromAddress(): string {
    return (
      process.env.SMTP_FROM ?? 'SocietyManagement <no-reply@societymanagement.example>'
    );
  }

  private getAdminRecipient(): string {
    return (
      process.env.DEMO_ADMIN_EMAIL ??
      process.env.SEED_SUPER_ADMIN_EMAIL ??
      'superadmin@societymanagement.example'
    );
  }

  async sendDemoAdminNotification(lead: DemoLeadEmailPayload): Promise<void> {
    const to = this.getAdminRecipient();
    const subject = `New Demo Request #${lead.id} - ${lead.societyName}`;
    const text = [
      `A new demo request has been submitted (#${lead.id}).`,
      '',
      `Name: ${lead.contactPerson}`,
      `Society: ${lead.societyName}`,
      `City: ${lead.city ?? 'N/A'}`,
      `Total Flats: ${lead.unitsCount || 'N/A'}`,
      `Phone: ${lead.phone}`,
      `Email: ${lead.email}`,
      `Message: ${lead.message ?? 'N/A'}`,
    ].join('\n');

    await this.sendMail({
      to,
      subject,
      text,
      category: 'demo-admin-notification',
    });
  }

  async sendDemoRequesterConfirmation(
    lead: DemoLeadEmailPayload,
  ): Promise<void> {
    const subject = `We received your demo request - ${lead.societyName}`;
    const text = [
      `Hi ${lead.contactPerson},`,
      '',
      `Thank you for requesting a demo of SocietyManagement for ${lead.societyName}.`,
      `Your reference ID is #${lead.id}.`,
      '',
      'Our team will contact you shortly to schedule a walkthrough.',
      '',
      'Best regards,',
      'SocietyManagement Team',
    ].join('\n');

    await this.sendMail({
      to: lead.email,
      subject,
      text,
      category: 'demo-requester-confirmation',
    });
  }

  private async sendMail(options: {
    to: string;
    subject: string;
    text: string;
    category?: MailCategory;
  }): Promise<void> {
    const category = options.category ?? 'system';
    if (!this.transporter) {
      this.logger.log(
        `[Mail skipped] Category: ${category} | To: ${options.to} | Subject: ${options.subject}`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: this.getFromAddress(),
      to: options.to,
      subject: options.subject,
      text: options.text,
      headers: {
        'X-MT-Category': category,
        'X-Email-Category': category,
      },
    });
  }
}
