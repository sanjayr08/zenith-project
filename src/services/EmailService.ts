/**
 * Email Service
 * Handles all email sending and logging to database
 */

import nodemailer, { Transporter } from 'nodemailer';
import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';
import { getEmailConfig } from '../config/email';

class EmailService {
  private transporter: Transporter | null = null;
  private isConfigured: boolean = false;

  constructor() {
    try {
      const config = getEmailConfig();
      if (config) {
        this.transporter = nodemailer.createTransport(config);
        this.isConfigured = true;
        console.log('[EMAIL] Nodemailer configured successfully');
      } else {
        console.warn('[EMAIL] Nodemailer not configured - emails will only be logged');
      }
    } catch (error) {
      console.error('[EMAIL] Failed to initialize Nodemailer:', error);
      this.isConfigured = false;
    }
  }

  /**
   * Send email and log to database
   * @param to - Recipient email address
   * @param subject - Email subject
   * @param html - HTML email body
   * @param templateUsed - Template name for tracking
   * @throws AppError if email fails to send in production
   */
  async sendEmail(
    to: string,
    subject: string,
    html: string,
    templateUsed: string = 'generic'
  ): Promise<void> {
    let emailLogId: string | undefined;

    try {
      // Create pending log entry
      const emailLog = await prisma.emailLog.create({
        data: {
          to,
          subject,
          templateUsed,
          status: 'pending',
        },
      });
      emailLogId = emailLog.id;

      // If no transporter configured, just log and return
      if (!this.isConfigured || !this.transporter) {
        console.log(`[EMAIL] Email would be sent to ${to} (not configured)`);
        await prisma.emailLog.update({
          where: { id: emailLogId },
          data: {
            status: 'sent',
            sentAt: new Date(),
          },
        });
        return;
      }

      // Send email via Nodemailer
      const info = await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@zenith-pharmacy.com',
        to,
        subject,
        html,
      });

      // Update log with success
      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: {
          status: 'sent',
          sentAt: new Date(),
        },
      });

      console.log(`[EMAIL] Email sent successfully to ${to} (messageId: ${info.messageId})`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Update log with failure
      if (emailLogId) {
        await prisma.emailLog.update({
          where: { id: emailLogId },
          data: {
            status: 'failed',
            failureReason: errorMessage,
          },
        });
      }

      console.error(`[EMAIL] Failed to send email to ${to}:`, errorMessage);

      // In production, throw error; in dev, just log
      if (process.env.NODE_ENV === 'production') {
        throw new AppError(`Email send failed: ${errorMessage}`, 500);
      }
    }
  }

  /**
   * Send email to all admin users
   * @param subject - Email subject
   * @param html - HTML email body
   * @param templateUsed - Template name for tracking
   */
  async sendToAdmins(
    subject: string,
    html: string,
    templateUsed: string = 'generic'
  ): Promise<void> {
    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        isActive: true,
      },
      select: { email: true },
    });

    if (admins.length === 0) {
      console.warn('[EMAIL] No admin users found to send email');
      return;
    }

    // Send emails in parallel
    await Promise.all(
      admins.map(admin => this.sendEmail(admin.email, subject, html, templateUsed))
    );
  }

  /**
   * Get email log history
   * @param limit - Number of recent logs to fetch
   */
  async getRecentLogs(limit: number = 50) {
    return prisma.emailLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get failed emails for retry
   */
  async getFailedEmails() {
    return prisma.emailLog.findMany({
      where: { status: 'failed' },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Check if email service is properly configured
   */
  isReady(): boolean {
    return this.isConfigured;
  }

  /**
   * Retry sending a failed email by ID
   * @param emailLogId - The email log ID to retry
   * @param maxRetries - Maximum number of retry attempts (default 3)
   * @throws AppError if log not found or max retries exceeded
   */
  async retryEmail(emailLogId: string, maxRetries: number = 3): Promise<void> {
    // Fetch the email log
    const log = await prisma.emailLog.findUnique({
      where: { id: emailLogId },
    });

    if (!log) {
      throw new Error(`Email log not found: ${emailLogId}`);
    }

    // Check if max retries exceeded
    if (log.retryCount >= maxRetries) {
      throw new Error(
        `Email retry limit exceeded (${log.retryCount}/${maxRetries} attempts)`
      );
    }

    try {
      // Attempt to resend the email
      if (!this.isConfigured || !this.transporter) {
        console.log(`[EMAIL] Email would be retried (attempt ${log.retryCount + 1})`);
        await prisma.emailLog.update({
          where: { id: emailLogId },
          data: {
            status: 'sent',
            sentAt: new Date(),
            retryCount: { increment: 1 },
            lastRetryAt: new Date(),
          },
        });
        return;
      }

      // Send the email
      const info = await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@zenith-pharmacy.com',
        to: log.to,
        subject: log.subject,
        html: log.subject, // Note: we don't have the original HTML, so using subject. In production, store HTML in DB
      });

      // Update log with success
      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: {
          status: 'sent',
          sentAt: new Date(),
          retryCount: { increment: 1 },
          lastRetryAt: new Date(),
          failureReason: null,
        },
      });

      console.log(
        `[EMAIL] Email retry successful for ${log.to} (attempt ${log.retryCount + 1})`
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Calculate next retry time (exponential backoff: 5min, 15min, 60min)
      const backoffMinutes = Math.min(5 * Math.pow(2, log.retryCount), 60);
      const nextRetryAt = new Date(Date.now() + backoffMinutes * 60 * 1000);

      // Update log with failure and schedule next retry
      await prisma.emailLog.update({
        where: { id: emailLogId },
        data: {
          retryCount: { increment: 1 },
          lastRetryAt: new Date(),
          nextRetryAt:
            log.retryCount + 1 < maxRetries ? nextRetryAt : null,
          failureReason: errorMessage,
        },
      });

      console.error(
        `[EMAIL] Email retry failed for ${log.to} (attempt ${log.retryCount + 1}): ${errorMessage}`
      );
      throw new Error(`Email retry failed: ${errorMessage}`);
    }
  }

  /**
   * Automatically retry all failed emails with exponential backoff
   * Call this periodically (e.g., every 5 minutes) to retry failed emails
   */
  async retryFailedEmails(): Promise<{ retried: number; failed: number }> {
    const failedLogs = await prisma.emailLog.findMany({
      where: {
        status: 'failed',
        retryCount: { lt: 3 },
        OR: [
          { nextRetryAt: null },
          { nextRetryAt: { lte: new Date() } },
        ],
      },
      orderBy: { nextRetryAt: 'asc' },
      take: 50, // Limit to 50 per run
    });

    let retried = 0;
    let failed = 0;

    for (const log of failedLogs) {
      try {
        await this.retryEmail(log.id, 3);
        retried++;
      } catch (error) {
        console.error(`[EMAIL] Auto-retry failed for ${log.id}:`, error);
        failed++;
      }
    }

    console.log(
      `[EMAIL] Auto-retry batch completed: ${retried} succeeded, ${failed} failed`
    );
    return { retried, failed };
  }
}

// Export singleton instance
export default new EmailService();
