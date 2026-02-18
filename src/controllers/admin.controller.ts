/**
 * Admin Controller
 * Handles admin dashboard endpoints including email logs, delivery metrics, and system monitoring
 */

// @ts-nocheck
import { Request, Response } from 'express';
import prisma from '../prismaClient';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import EmailService from '../services/EmailService';

/**
 * Get email logs with pagination and filtering
 * Query params:
 *   - limit: number of logs per page (default 50)
 *   - offset: pagination offset (default 0)
 *   - status: filter by status (sent, failed, pending)
 *   - to: filter by recipient email
 *   - templateUsed: filter by template name
 *   - startDate: filter by start date (ISO string)
 *   - endDate: filter by end date (ISO string)
 */
export const getEmailLogs = catchAsync(async (req: Request, res: Response) => {
  const {
    limit = 50,
    offset = 0,
    status,
    to,
    templateUsed,
    startDate,
    endDate,
  } = req.query;

  // Build filter conditions
  const where: any = {};

  if (status) {
    where.status = status as string;
  }

  if (to) {
    where.to = {
      contains: to as string,
      mode: 'insensitive',
    };
  }

  if (templateUsed) {
    where.templateUsed = templateUsed as string;
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) {
      where.createdAt.gte = new Date(startDate as string);
    }
    if (endDate) {
      where.createdAt.lte = new Date(endDate as string);
    }
  }

  // Get total count for pagination
  const total = await prisma.emailLog.count({ where });

  // Fetch logs
  const logs = await prisma.emailLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: parseInt(limit as string),
    skip: parseInt(offset as string),
  });

  res.status(200).json({
    status: 'success',
    data: {
      logs,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        pages: Math.ceil(total / parseInt(limit as string)),
      },
    },
  });
});

/**
 * Get email delivery statistics and metrics
 * Returns:
 *   - Total emails sent/failed/pending
 *   - Success rate and failure rate
 *   - Most common failure reasons
 *   - Email volume by template type
 *   - Delivery performance over time
 */
export const getEmailStats = catchAsync(async (req: Request, res: Response) => {
  const { days = 7 } = req.query;

  const daysAgo = new Date();
  daysAgo.setDate(daysAgo.getDate() - parseInt(days as string));

  // Get basic stats
  const [total, sent, failed, pending] = await Promise.all([
    prisma.emailLog.count({
      where: { createdAt: { gte: daysAgo } },
    }),
    prisma.emailLog.count({
      where: {
        status: 'sent',
        createdAt: { gte: daysAgo },
      },
    }),
    prisma.emailLog.count({
      where: {
        status: 'failed',
        createdAt: { gte: daysAgo },
      },
    }),
    prisma.emailLog.count({
      where: {
        status: 'pending',
        createdAt: { gte: daysAgo },
      },
    }),
  ]);

  // Get failure reasons
  const failureReasons = await prisma.emailLog.findMany({
    where: {
      status: 'failed',
      failureReason: { not: null },
      createdAt: { gte: daysAgo },
    },
    select: { failureReason: true },
  });

  // Group failures by reason
  const failureReasonMap: Record<string, number> = {};
  for (const log of failureReasons) {
    const reason = log.failureReason || 'Unknown';
    failureReasonMap[reason] = (failureReasonMap[reason] || 0) + 1;
  }

  // Get emails by template
  const emailsByTemplate = await prisma.emailLog.groupBy({
    by: ['templateUsed'],
    where: { createdAt: { gte: daysAgo } },
    _count: {
      id: true,
    },
  });

  // Get daily stats for chart
  const dailyStats = await prisma.$queryRaw<
    Array<{ date: string; sent: number; failed: number; total: number }>
  >`
    SELECT
      DATE("createdAt") as date,
      COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent,
      COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed,
      COUNT(*) as total
    FROM email_logs
    WHERE "createdAt" >= ${daysAgo}
    GROUP BY DATE("createdAt")
    ORDER BY date ASC
  `;

  // Calculate success rate
  const successRate = total > 0 ? ((sent / total) * 100).toFixed(2) : 0;
  const failureRate = total > 0 ? ((failed / total) * 100).toFixed(2) : 0;

  res.status(200).json({
    status: 'success',
    data: {
      summary: {
        period: `Last ${days} days`,
        total,
        sent,
        failed,
        pending,
        successRate: `${successRate}%`,
        failureRate: `${failureRate}%`,
      },
      topFailureReasons: Object.entries(failureReasonMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([reason, count]) => ({ reason, count })),
      emailsByTemplate: emailsByTemplate.map(item => ({
        template: item.templateUsed,
        count: item._count.id,
      })),
      dailyStats: dailyStats.map(stat => ({
        date: stat.date,
        sent: Number(stat.sent),
        failed: Number(stat.failed),
        total: Number(stat.total),
      })),
    },
  });
});

/**
 * Get a single email log with details
 */
export const getEmailLogById = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const log = await prisma.emailLog.findUnique({
      where: { id },
    });

    if (!log) {
      throw new AppError('Email log not found', 404);
    }

    res.status(200).json({
      status: 'success',
      data: { log },
    });
  }
);

/**
 * Get email delivery summary by template type
 * Useful for understanding which email types have issues
 */
export const getEmailTemplateStats = catchAsync(
  async (req: Request, res: Response) => {
    const templates = await prisma.emailLog.groupBy({
      by: ['templateUsed'],
      _count: {
        id: true,
        status: true,
      },
      _avg: {
        sentAt: true,
      },
    });

    // Get detailed stats per template
    const templateStats = await Promise.all(
      templates.map(async template => {
        const [sent, failed, pending] = await Promise.all([
          prisma.emailLog.count({
            where: {
              templateUsed: template.templateUsed,
              status: 'sent',
            },
          }),
          prisma.emailLog.count({
            where: {
              templateUsed: template.templateUsed,
              status: 'failed',
            },
          }),
          prisma.emailLog.count({
            where: {
              templateUsed: template.templateUsed,
              status: 'pending',
            },
          }),
        ]);

        const total = sent + failed + pending;
        const successRate = total > 0 ? ((sent / total) * 100).toFixed(2) : 0;

        return {
          template: template.templateUsed,
          total,
          sent,
          failed,
          pending,
          successRate: `${successRate}%`,
        };
      })
    );

    res.status(200).json({
      status: 'success',
      data: {
        templates: templateStats.sort(
          (a, b) => parseFloat(b.successRate) - parseFloat(a.successRate)
        ),
      },
    });
  }
);

/**
 * Get list of failed emails that may need retrying
 */
export const getFailedEmails = catchAsync(
  async (req: Request, res: Response) => {
    const { limit = 20, offset = 0 } = req.query;

    const failed = await prisma.emailLog.findMany({
      where: { status: 'failed' },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.emailLog.count({
      where: { status: 'failed' },
    });

    res.status(200).json({
      status: 'success',
      data: {
        failed,
        pagination: {
          total,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
        },
      },
    });
  }
);

/**
 * Get activity summary for dashboard widget
 */
export const getAdminDashboardSummary = catchAsync(
  async (req: Request, res: Response) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Emails sent today
    const emailsSentToday = await prisma.emailLog.count({
      where: {
        status: 'sent',
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    // Failed emails today
    const emailsFailedToday = await prisma.emailLog.count({
      where: {
        status: 'failed',
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    // Total admins
    const adminCount = await prisma.user.count({
      where: { role: 'ADMIN' },
    });

    // Recent failed email
    const recentFailure = await prisma.emailLog.findFirst({
      where: { status: 'failed' },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      status: 'success',
      data: {
        emailsSentToday,
        emailsFailedToday,
        adminCount,
        lastFailureAt: recentFailure?.createdAt || null,
        lastFailureReason: recentFailure?.failureReason || null,
      },
    });
  }
);

/**
 * Manually retry a failed email by ID
 * @param id - Email log ID
 */
export const retryEmailLog = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
      await EmailService.retryEmail(id, 3);

      const updatedLog = await prisma.emailLog.findUnique({
        where: { id },
      });

      res.status(200).json({
        status: 'success',
        message: 'Email retry initiated',
        data: { log: updatedLog },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new AppError(errorMessage, 400);
    }
  }
);

/**
 * Get all emails ready for automatic retry
 * Shows failed emails that haven't exceeded max attempts
 */
export const getRetryableEmails = catchAsync(
  async (req: Request, res: Response) => {
    const { limit = 20, offset = 0 } = req.query;

    const retryable = await prisma.emailLog.findMany({
      where: {
        status: 'failed',
        retryCount: { lt: 3 },
        OR: [
          { nextRetryAt: null },
          { nextRetryAt: { lte: new Date() } },
        ],
      },
      orderBy: { nextRetryAt: 'asc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.emailLog.count({
      where: {
        status: 'failed',
        retryCount: { lt: 3 },
      },
    });

    res.status(200).json({
      status: 'success',
      data: {
        retryable,
        pagination: {
          total,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
        },
      },
    });
  }
);

/**
 * Trigger automatic email retry for all eligible failed emails
 * Respects exponential backoff schedule
 */
export const triggerEmailRetry = catchAsync(
  async (req: Request, res: Response) => {
    const result = await EmailService.retryFailedEmails();

    res.status(200).json({
      status: 'success',
      message: 'Email retry batch completed',
      data: result,
    });
  }
);
