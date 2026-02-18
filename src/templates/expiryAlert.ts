/**
 * Expiry Alert Email Template
 * Notifies admins about drugs expiring soon
 */

export interface ExpiryAlertData {
  drugName: string;
  batchNumber: string;
  expiryDate: string;
  daysUntilExpiry: number;
  quantityRemaining: number;
  riskScore: number; // 0-100
  recommendedAction: string;
}

export function expiryAlertTemplate(alerts: ExpiryAlertData[]): string {
  const sortedAlerts = alerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  const alertRows = sortedAlerts
    .map(
      alert => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">
        <strong>${alert.drugName}</strong><br/>
        <small style="color: #666;">Batch: ${alert.batchNumber}</small>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">
        ${alert.daysUntilExpiry} days
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">
        ${alert.expiryDate}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">
        ${alert.quantityRemaining}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">
        <span style="background-color: ${getRiskColor(alert.riskScore)}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
          ${alert.riskScore}/100
        </span>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; font-size: 13px;">
        ${alert.recommendedAction}
      </td>
    </tr>
  `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
    .container { max-width: 900px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f44336; color: white; padding: 20px; border-radius: 4px; margin-bottom: 20px; }
    .header h2 { margin: 0; }
    .content { background-color: #f9f9f9; padding: 20px; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background-color: #2196F3; color: white; padding: 12px; text-align: left; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>⚠️ Expiry Alert - Action Required</h2>
      <p>You have ${alerts.length} item(s) expiring soon in your pharmacy inventory.</p>
    </div>

    <div class="content">
      <p>The following drugs will expire soon and require immediate attention:</p>

      <table>
        <thead>
          <tr>
            <th>Drug & Batch</th>
            <th>Days Remaining</th>
            <th>Expiry Date</th>
            <th>Qty</th>
            <th>Risk Score</th>
            <th>Recommended Action</th>
          </tr>
        </thead>
        <tbody>
          ${alertRows}
        </tbody>
      </table>

      <h3>Action Required:</h3>
      <ul>
        <li><strong>Critical (Score ≥90):</strong> Discount deeply or donate immediately</li>
        <li><strong>High (Score ≥70):</strong> Apply 30-50% discount to sell quickly</li>
        <li><strong>Medium (Score ≥50):</strong> Monitor closely and consider discounts</li>
        <li><strong>Watch (Score ≥30):</strong> Plan promotions for the next month</li>
      </ul>

      <p><a href="https://zenith.pharmacy/admin/analytics" style="display: inline-block; background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">View Full Analytics</a></p>
    </div>

    <div class="footer">
      <p>This is an automated alert from Zenith Pharmacy Inventory System. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `;
}

function getRiskColor(score: number): string {
  if (score >= 90) return '#d32f2f'; // Red
  if (score >= 70) return '#f57c00'; // Orange
  if (score >= 50) return '#fbc02d'; // Yellow
  if (score >= 30) return '#fdd835'; // Light yellow
  return '#4caf50'; // Green
}
