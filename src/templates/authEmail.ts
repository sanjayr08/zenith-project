/**
 * Auth Email Templates
 * Welcome, password reset, and account confirmation emails
 */

export interface WelcomeEmailData {
  name: string;
  email: string;
  role: string;
  loginUrl?: string;
}

export interface PasswordResetEmailData {
  name: string;
  resetLink: string;
  expiresInHours?: number;
}

export function welcomeEmailTemplate(data: WelcomeEmailData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 4px 4px 0 0; }
    .header h1 { margin: 0; font-size: 28px; }
    .content { background-color: #f9f9f9; padding: 30px; border-radius: 0 0 4px 4px; }
    .button { display: inline-block; background-color: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
    .role-badge { background-color: #e0e7ff; color: #667eea; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to Zenith Pharmacy!</h1>
      <p>Your account has been created successfully</p>
    </div>

    <div class="content">
      <p>Hello <strong>${data.name}</strong>,</p>

      <p>Welcome to <strong>Zenith Pharmacy Inventory System</strong>! Your account has been set up with the following role:</p>

      <p style="text-align: center;">
        <span class="role-badge">${data.role.toUpperCase()}</span>
      </p>

      <p>As a ${data.role.toLowerCase()} user, you'll have access to:</p>
      <ul>
        <li>Real-time inventory tracking</li>
        <li>FEFO (First-Expiry-First-Out) sales processing</li>
        <li>Expiry risk analysis and alerts</li>
        <li>Sales analytics and reporting</li>
        ${data.role === 'ADMIN' ? '<li>Admin dashboard and user management</li>' : ''}
      </ul>

      <p>Your login credentials are:</p>
      <ul>
        <li><strong>Email:</strong> ${data.email}</li>
        <li><strong>Password:</strong> Set during registration</li>
      </ul>

      ${data.loginUrl ? `<p><a href="${data.loginUrl}" class="button">Log In Now</a></p>` : ''}

      <h3>Getting Started:</h3>
      <ol>
        <li>Log in to your account</li>
        <li>Complete your user profile</li>
        <li>Review the dashboard for current inventory status</li>
        <li>Familiarize yourself with the alert system</li>
      </ol>

      <p>If you have any questions or need assistance, please contact support.</p>
    </div>

    <div class="footer">
      <p>This is an automated email from Zenith Pharmacy Inventory System. Please do not reply to this email. If you did not create this account, please contact us immediately.</p>
    </div>
  </div>
</body>
</html>
  `;
}

export function passwordResetTemplate(data: PasswordResetEmailData): string {
  const expiresText = data.expiresInHours
    ? `This link will expire in ${data.expiresInHours} hours.`
    : 'This link will expire in 24 hours.';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #2196F3; color: white; padding: 30px; text-align: center; border-radius: 4px 4px 0 0; }
    .header h1 { margin: 0; font-size: 28px; }
    .content { background-color: #f9f9f9; padding: 30px; border-radius: 0 0 4px 4px; }
    .button { display: inline-block; background-color: #2196F3; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .warning-box { background-color: #fff3e0; border-left: 4px solid #ff9800; padding: 12px; margin: 15px 0; border-radius: 4px; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
    .code-box { background-color: #f0f0f0; padding: 12px; border-radius: 4px; font-family: monospace; word-break: break-all; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Reset Your Password</h1>
    </div>

    <div class="content">
      <p>Hello <strong>${data.name}</strong>,</p>

      <p>We received a request to reset your password for your Zenith Pharmacy account. Click the button below to create a new password:</p>

      <p style="text-align: center;">
        <a href="${data.resetLink}" class="button">Reset Password</a>
      </p>

      <p>Or copy this link:</p>
      <div class="code-box">${data.resetLink}</div>

      <p style="color: #f57c00; font-weight: bold;">⏰ ${expiresText}</p>

      <div class="warning-box">
        <strong>⚠️ Security Notice:</strong> If you did not request a password reset, please ignore this email. Your account is secure. Do not share this link with anyone.
      </div>

      <h3>For your security:</h3>
      <ul>
        <li>Never share this link with anyone</li>
        <li>Create a strong password with at least 8 characters</li>
        <li>Use a unique password not used elsewhere</li>
      </ul>
    </div>

    <div class="footer">
      <p>This is an automated email from Zenith Pharmacy Inventory System. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `;
}
