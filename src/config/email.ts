/**
 * Email Configuration
 * Handles SMTP setup and validation
 */

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: string;
}

/**
 * Get email configuration from environment variables
 * Falls back to development defaults (console logging)
 */
export function getEmailConfig(): EmailConfig | null {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASSWORD,
    SMTP_FROM,
  } = process.env;

  // If any SMTP config is missing, return null (email disabled)
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Email configuration missing. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM'
      );
    }
    console.warn('[EMAIL] SMTP configuration not found - email sending disabled for development');
    return null;
  }

  return {
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    secure: parseInt(SMTP_PORT, 10) === 465, // 465 = SSL, 587 = TLS
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASSWORD,
    },
    from: SMTP_FROM || 'noreply@zenith-pharmacy.com',
  };
}

/**
 * Validate email configuration
 */
export function validateEmailConfig(): boolean {
  const config = getEmailConfig();
  if (!config) {
    return false;
  }

  if (!config.host || !config.port || !config.auth.user || !config.auth.pass) {
    throw new Error('Invalid email configuration');
  }

  return true;
}
