/**
 * Analytics Digest Email Template
 * Weekly summary of sales, inventory, and metrics
 */

export interface DailySalesSummary {
  date: string;
  revenue: number;
  itemsSold: number;
  transactionCount: number;
}

export interface AnalyticsDigestData {
  period: {
    startDate: string;
    endDate: string;
  };
  salesSummary: {
    totalRevenue: number;
    totalUnits: number;
    totalTransactions: number;
    dailyData: DailySalesSummary[];
  };
  topSellingDrugs: Array<{
    name: string;
    unitsSold: number;
    revenue: number;
  }>;
  expiryRisks: Array<{
    drugName: string;
    batchCount: number;
    totalQuantity: number;
    criticalCount: number;
  }>;
  reorderRecommendations: Array<{
    drugName: string;
    currentStock: number;
    recommendedQuantity: number;
    estimatedCost: number;
  }>;
  metrics: {
    averageTransactionValue: number;
    bestSdayOfWeek: string;
    inventoryTurnover: number;
    wastePercentage: number;
  };
}

export function analyticsDigestTemplate(data: AnalyticsDigestData): string {
  const topDrugsHtml = data.topSellingDrugs
    .slice(0, 5)
    .map(
      (drug, idx) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">${idx + 1}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">${drug.name}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">${drug.unitsSold}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: right;">$${drug.revenue.toFixed(2)}</td>
    </tr>
  `
    )
    .join('');

  const reorderHtml = data.reorderRecommendations
    .slice(0, 5)
    .map(
      item => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">${item.drugName}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">${item.currentStock}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">${item.recommendedQuantity}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: right;">$${item.estimatedCost.toFixed(2)}</td>
    </tr>
  `
    )
    .join('');

  const expiryHtml = data.expiryRisks
    .slice(0, 5)
    .map(
      item => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">${item.drugName}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">${item.batchCount}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">${item.totalQuantity}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">
        <span style="background-color: ${item.criticalCount > 0 ? '#d32f2f' : '#4caf50'}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
          ${item.criticalCount > 0 ? `${item.criticalCount} critical` : 'OK'}
        </span>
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
    .container { max-width: 1000px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 4px; margin-bottom: 20px; }
    .header h1 { margin: 0; }
    .header p { margin: 10px 0 0 0; opacity: 0.9; }
    .metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin: 20px 0; }
    .metric-card { background-color: #f5f5f5; padding: 15px; border-radius: 4px; text-align: center; }
    .metric-card .label { font-size: 12px; color: #666; text-transform: uppercase; }
    .metric-card .value { font-size: 24px; font-weight: bold; color: #667eea; margin: 5px 0 0 0; }
    .section { margin-bottom: 30px; }
    .section h2 { color: #667eea; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th { background-color: #f5f5f5; padding: 12px; text-align: left; font-weight: bold; border-bottom: 2px solid #667eea; }
    .alert-box { background-color: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; margin: 15px 0; border-radius: 4px; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
    .button { display: inline-block; background-color: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Weekly Analytics Digest</h1>
      <p>Summary for ${data.period.startDate} to ${data.period.endDate}</p>
    </div>

    <!-- Key Metrics -->
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="label">Total Revenue</div>
        <div class="value">$${data.salesSummary.totalRevenue.toFixed(2)}</div>
      </div>
      <div class="metric-card">
        <div class="label">Units Sold</div>
        <div class="value">${data.salesSummary.totalUnits}</div>
      </div>
      <div class="metric-card">
        <div class="label">Transactions</div>
        <div class="value">${data.salesSummary.totalTransactions}</div>
      </div>
      <div class="metric-card">
        <div class="label">Avg. Transaction</div>
        <div class="value">$${data.metrics.averageTransactionValue.toFixed(2)}</div>
      </div>
    </div>

    <!-- Top Selling Drugs -->
    <div class="section">
      <h2>🏆 Top 5 Selling Drugs</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Drug Name</th>
            <th>Units Sold</th>
            <th style="text-align: right;">Revenue</th>
          </tr>
        </thead>
        <tbody>
          ${topDrugsHtml}
        </tbody>
      </table>
    </div>

    <!-- Reorder Recommendations -->
    <div class="section">
      <h2>📦 Reorder Recommendations</h2>
      ${data.reorderRecommendations.length > 0 ? `
        <table>
          <thead>
            <tr>
              <th>Drug Name</th>
              <th style="text-align: center;">Current Stock</th>
              <th style="text-align: center;">Qty to Order</th>
              <th style="text-align: right;">Est. Cost</th>
            </tr>
          </thead>
          <tbody>
            ${reorderHtml}
          </tbody>
        </table>
      ` : '<p>No reorder recommendations at this time.</p>'}
    </div>

    <!-- Expiry Risks -->
    <div class="section">
      <h2>⚠️ Expiry Risk Summary</h2>
      ${data.expiryRisks.length > 0 ? `
        <table>
          <thead>
            <tr>
              <th>Drug Name</th>
              <th style="text-align: center;">Batches</th>
              <th style="text-align: center;">Total Qty</th>
              <th style="text-align: center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${expiryHtml}
          </tbody>
        </table>
      ` : '<p>No expiry risks detected.</p>'}
    </div>

    <!-- Business Insights -->
    <div class="section">
      <h2>💡 This Week's Insights</h2>
      <ul>
        <li><strong>Busiest Day:</strong> ${data.metrics.bestSdayOfWeek}</li>
        <li><strong>Inventory Turnover:</strong> ${data.metrics.inventoryTurnover.toFixed(1)}x per month</li>
        <li><strong>Waste Rate:</strong> ${data.metrics.wastePercentage.toFixed(2)}% (${data.metrics.wastePercentage > 5 ? '⚠️ High' : '✓ Normal'})</li>
      </ul>
    </div>

    ${data.metrics.wastePercentage > 5 ? `
      <div class="alert-box">
        <strong>⚠️ High Waste Alert:</strong> Your waste rate is above 5%. Consider reviewing expiry management and promotions for slow-moving items.
      </div>
    ` : ''}

    <p><a href="https://zenith.pharmacy/admin/analytics" class="button">View Full Analytics Dashboard</a></p>

    <div class="footer">
      <p>This is an automated weekly digest from Zenith Pharmacy Inventory System. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `;
}
