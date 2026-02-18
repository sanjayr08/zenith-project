/**
 * Low Stock Alert Email Template
 * Notifies admins when inventory falls below reorder point
 */

export interface LowStockAlertData {
  drugName: string;
  currentStock: number;
  reorderPoint: number;
  reorderQuantity: number;
  supplierId?: string;
  supplierName?: string;
  leadTimeDays: number;
  estimatedRunoutDays: number;
  estimatedRevenue: string;
}

export function lowStockAlertTemplate(alerts: LowStockAlertData[]): string {
  const alertRows = alerts
    .map(
      alert => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">
        <strong>${alert.drugName}</strong><br/>
        <small style="color: #666;">Current: ${alert.currentStock} units</small>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">
        ${alert.reorderPoint}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">
        ${alert.supplierName || 'Not assigned'}<br/>
        <small style="color: #666;">Lead time: ${alert.leadTimeDays} days</small>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">
        ${alert.reorderQuantity}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">
        ${alert.estimatedRunoutDays} days
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">
        ~${alert.estimatedRevenue}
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
    .header { background-color: #ff9800; color: white; padding: 20px; border-radius: 4px; margin-bottom: 20px; }
    .header h2 { margin: 0; }
    .content { background-color: #f9f9f9; padding: 20px; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background-color: #2196F3; color: white; padding: 12px; text-align: left; }
    .alert-box { background-color: #fff3e0; border-left: 4px solid #ff9800; padding: 12px; margin: 15px 0; border-radius: 4px; }
    .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>📦 Low Stock Alert - Order Required</h2>
      <p>You have ${alerts.length} item(s) below their reorder point.</p>
    </div>

    <div class="content">
      <div class="alert-box">
        <strong>⏰ Priority:</strong> Review these items and place orders to avoid stockouts during peak demand.
      </div>

      <p>The following drugs are running low and should be reordered immediately:</p>

      <table>
        <thead>
          <tr>
            <th>Drug Name</th>
            <th>Reorder Point</th>
            <th>Supplier</th>
            <th>Qty to Order</th>
            <th>Est. Runout</th>
            <th>Avg Monthly Revenue</th>
          </tr>
        </thead>
        <tbody>
          ${alertRows}
        </tbody>
      </table>

      <h3>Next Steps:</h3>
      <ol>
        <li>Review supplier lead times above</li>
        <li>Consider ordering now to prevent stockouts</li>
        <li>Check for alternative suppliers if current one has delays</li>
        <li>Monitor sales velocity to adjust reorder quantities</li>
      </ol>

      <p><a href="https://zenith.pharmacy/admin/purchase" style="display: inline-block; background-color: #ff9800; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Create Purchase Order</a></p>
    </div>

    <div class="footer">
      <p>This is an automated alert from Zenith Pharmacy Inventory System. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `;
}
