# Admin Email Dashboard - API Documentation

## Overview
The Admin Email Dashboard provides comprehensive monitoring and management of email communications in Zenith Pharmacy. All endpoints require **ADMIN role** and JWT authentication.

**Base URL**: `/api/v1/admin`

---

## Endpoints

### 1. Get Email Logs
**Endpoint**: `GET /email-logs`

**Authentication**: Required (Admin only)

**Description**: Retrieve email logs with pagination, filtering, and sorting capabilities.

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 50 | Number of records per page |
| `offset` | number | 0 | Pagination offset (skip count) |
| `status` | string | - | Filter by status: `sent`, `failed`, `pending` |
| `to` | string | - | Filter by recipient email (partial match) |
| `templateUsed` | string | - | Filter by template: `expiryAlert`, `lowStockAlert`, `authEmail`, `analyticsDigest` |
| `startDate` | ISO string | - | Filter emails from this date onwards |
| `endDate` | ISO string | - | Filter emails up to this date |

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs?status=failed&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "logs": [
      {
        "id": "log-123",
        "to": "admin@pharmacy.com",
        "subject": "⚠️ Low Stock Alert - Aspirin needs reordering",
        "templateUsed": "lowStockAlert",
        "status": "sent",
        "sentAt": "2025-02-17T10:30:00Z",
        "openedAt": null,
        "failureReason": null,
        "createdAt": "2025-02-17T10:29:55Z",
        "updatedAt": "2025-02-17T10:30:00Z"
      }
    ],
    "pagination": {
      "total": 150,
      "limit": 20,
      "offset": 0,
      "pages": 8
    }
  }
}
```

---

### 2. Get Email Statistics
**Endpoint**: `GET /email-logs/stats`

**Authentication**: Required (Admin only)

**Description**: Get comprehensive email delivery statistics, including success rates, failure reasons, and daily trends.

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `days` | number | 7 | Number of days to analyze |

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/stats?days=30" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "summary": {
      "period": "Last 7 days",
      "total": 245,
      "sent": 235,
      "failed": 8,
      "pending": 2,
      "successRate": "95.92%",
      "failureRate": "3.27%"
    },
    "topFailureReasons": [
      {
        "reason": "Connection timeout",
        "count": 5
      },
      {
        "reason": "Invalid recipient address",
        "count": 2
      },
      {
        "reason": "SMTP authentication failed",
        "count": 1
      }
    ],
    "emailsByTemplate": [
      {
        "template": "expiryAlert",
        "count": 98
      },
      {
        "template": "lowStockAlert",
        "count": 87
      },
      {
        "template": "analyticsDigest",
        "count": 50
      },
      {
        "template": "authEmail",
        "count": 10
      }
    ],
    "dailyStats": [
      {
        "date": "2025-02-10",
        "sent": 32,
        "failed": 1,
        "total": 33
      },
      {
        "date": "2025-02-11",
        "sent": 35,
        "failed": 0,
        "total": 35
      }
      // ... more days
    ]
  }
}
```

---

### 3. Get Template Statistics
**Endpoint**: `GET /email-logs/templates`

**Authentication**: Required (Admin only)

**Description**: Get detailed statistics for each email template type.

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/templates" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "templates": [
      {
        "template": "expiryAlert",
        "total": 98,
        "sent": 95,
        "failed": 2,
        "pending": 1,
        "successRate": "96.94%"
      },
      {
        "template": "authEmail",
        "total": 10,
        "sent": 10,
        "failed": 0,
        "pending": 0,
        "successRate": "100.00%"
      },
      {
        "template": "analyticsDigest",
        "total": 1,
        "sent": 1,
        "failed": 0,
        "pending": 0,
        "successRate": "100.00%"
      },
      {
        "template": "lowStockAlert",
        "total": 87,
        "sent": 82,
        "failed": 5,
        "pending": 0,
        "successRate": "94.25%"
      }
    ]
  }
}
```

---

### 4. Get Failed Emails
**Endpoint**: `GET /email-logs/failed`

**Authentication**: Required (Admin only)

**Description**: Get list of emails that failed to send. Useful for identifying issues and retrying.

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 20 | Number of records per page |
| `offset` | number | 0 | Pagination offset |

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/failed" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "failed": [
      {
        "id": "log-456",
        "to": "inactive-admin@pharmacy.com",
        "subject": "📊 Weekly Analytics Digest",
        "templateUsed": "analyticsDigest",
        "status": "failed",
        "sentAt": null,
        "failureReason": "Connection timeout: SMTP server not responding",
        "createdAt": "2025-02-17T09:00:00Z"
      },
      {
        "id": "log-789",
        "to": "invalid@example.invalid",
        "subject": "⚠️ Low Stock Alert - Paracetamol",
        "templateUsed": "lowStockAlert",
        "status": "failed",
        "sentAt": null,
        "failureReason": "Invalid recipient address: domain does not exist",
        "createdAt": "2025-02-16T15:30:00Z"
      }
    ],
    "pagination": {
      "total": 8,
      "limit": 20,
      "offset": 0
    }
  }
}
```

---

### 5. Get Email Log By ID
**Endpoint**: `GET /email-logs/:id`

**Authentication**: Required (Admin only)

**Description**: Retrieve a specific email log by ID.

**Path Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Email log ID |

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/log-123" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "log": {
      "id": "log-123",
      "to": "admin@pharmacy.com",
      "subject": "⚠️ Low Stock Alert - 3 items need reordering",
      "templateUsed": "lowStockAlert",
      "status": "sent",
      "sentAt": "2025-02-17T10:30:00Z",
      "openedAt": null,
      "failureReason": null,
      "createdAt": "2025-02-17T10:29:55Z",
      "updatedAt": "2025-02-17T10:30:00Z"
    }
  }
}
```

---

### 6. Get Dashboard Summary
**Endpoint**: `GET /dashboard-summary`

**Authentication**: Required (Admin only)

**Description**: Get quick overview metrics for the admin dashboard widget/home page.

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/dashboard-summary" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "emailsSentToday": 42,
    "emailsFailedToday": 2,
    "adminCount": 3,
    "lastFailureAt": "2025-02-17T14:25:00Z",
    "lastFailureReason": "SMTP connection timeout"
  }
}
```

---

## Use Cases & Examples

### Use Case 1: Monitor Daily Email Health
Check the health of email delivery each morning:

```bash
curl -X GET "http://localhost:5000/api/v1/admin/dashboard-summary" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

Quick overview shows if any emails failed overnight.

---

### Use Case 2: Investigate Low Stock Alert Delivery
Admin wants to verify that low stock alerts are being delivered:

```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs?templateUsed=lowStockAlert&status=sent&days=7" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### Use Case 3: Check Success Rate
Track overall email delivery performance over the last 30 days:

```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/stats?days=30" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

Returns success rate, failure patterns, and daily trends.

---

### Use Case 4: Find and Address SMTP Issues
Get failed emails to diagnose SMTP configuration problems:

```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/failed" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

Shows common failure reasons (timeout, auth failed, etc).

---

## Response Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad request (invalid query parameters) |
| 401 | Unauthorized (missing/invalid JWT) |
| 403 | Forbidden (non-admin user) |
| 404 | Not found (email log ID doesn't exist) |
| 500 | Server error |

---

## Sample Dashboard Widget HTML

```html
<!-- Admin Dashboard Widget Example -->
<div class="email-health-widget">
  <h3>📧 Email System Health</h3>

  <div class="metric-row">
    <span>Sent Today:</span>
    <strong id="sent-count">--</strong>
  </div>

  <div class="metric-row">
    <span>Failed Today:</span>
    <strong id="failed-count" class="text-danger">--</strong>
  </div>

  <div class="metric-row">
    <span>Admin Users:</span>
    <strong id="admin-count">--</strong>
  </div>

  <div class="metric-row">
    <span>Last Failure:</span>
    <small id="last-failure">--</small>
  </div>

  <script>
    async function updateEmailHealth() {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/v1/admin/dashboard-summary', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      document.getElementById('sent-count').textContent = data.data.emailsSentToday;
      document.getElementById('failed-count').textContent = data.data.emailsFailedToday;
      document.getElementById('admin-count').textContent = data.data.adminCount;
      document.getElementById('last-failure').textContent =
        data.data.lastFailureAt ?
        new Date(data.data.lastFailureAt).toLocaleTimeString() :
        'None';
    }

    // Update every 5 minutes
    updateEmailHealth();
    setInterval(updateEmailHealth, 5 * 60 * 1000);
  </script>
</div>
```

---

## Error Handling

All error responses follow this format:

```json
{
  "status": "error",
  "message": "Error description"
}
```

**Example**:
```json
{
  "status": "error",
  "message": "Email log not found"
}
```

---

## Future Enhancements

- [ ] **Retry Failed Emails**: `POST /email-logs/:id/retry` - Manually retry a failed email
- [ ] **Email Templates Admin**: Manage/preview email templates
- [ ] **Scheduled Reports**: Subscribe to weekly/monthly email delivery reports
- [ ] **Email Logs Export**: CSV/PDF export of logs
- [ ] **Email Performance Graphs**: Visual charts of delivery trends
- [ ] **Webhook Logs**: Track email open/click events (when integrating with email service provider)

