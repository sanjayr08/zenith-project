# Email Retry System - User Guide

## Overview

The Email Retry System allows admins to automatically and manually retry emails that failed to send. This includes intelligent exponential backoff scheduling and tracking of retry attempts.

---

## Features

✅ **Manual Retry**: Retry a specific failed email by ID
✅ **Automatic Retry**: Automatic batch retry with exponential backoff schedules
✅ **Smart Backoff**: Exponential delays (5min → 15min → 60min)
✅ **Retry Limits**: Maximum 3 attempts per email before giving up
✅ **Visibility**: Track retry attempts and next retry time
✅ **Production Ready**: Non-blocking, handles errors gracefully

---

## New Database Fields

The `EmailLog` model now tracks retries:

| Field | Type | Purpose |
|-------|------|---------|
| `retryCount` | Integer | Number of retry attempts made (0-3) |
| `lastRetryAt` | DateTime | When the last retry was attempted |
| `nextRetryAt` | DateTime | When the next automatic retry is scheduled |

---

## Endpoints

### 1. Manually Retry a Single Email
**Endpoint**: `POST /api/v1/admin/email-logs/:id/retry`

**Authentication**: Required (Admin only)

**Description**: Immediately attempt to resend a failed email.

**Path Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Email log ID |

**Example Request**:
```bash
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/log-123/retry" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

**Example Response (Success)**:
```json
{
  "status": "success",
  "message": "Email retry initiated",
  "data": {
    "log": {
      "id": "log-123",
      "to": "admin@pharmacy.com",
      "subject": "Low Stock Alert",
      "status": "sent",
      "sentAt": "2025-02-17T15:45:00Z",
      "retryCount": 1,
      "lastRetryAt": "2025-02-17T15:45:00Z",
      "nextRetryAt": null,
      "failureReason": null
    }
  }
}
```

**Error Response (Max Retries Exceeded)**:
```json
{
  "status": "error",
  "message": "Email retry limit exceeded (3/3 attempts)"
}
```

---

### 2. Get Retryable Emails
**Endpoint**: `GET /api/v1/admin/email-logs/retryable`

**Authentication**: Required (Admin only)

**Description**: Get all failed emails that are eligible for retry (haven't exceeded max attempts and backoff period has passed).

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 20 | Number of records per page |
| `offset` | number | 0 | Pagination offset |

**Example Request**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/retryable?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

**Example Response**:
```json
{
  "status": "success",
  "data": {
    "retryable": [
      {
        "id": "log-456",
        "to": "admin@pharmacy.com",
        "subject": "Expiry Alert",
        "templateUsed": "expiryAlert",
        "status": "failed",
        "retryCount": 1,
        "lastRetryAt": "2025-02-17T14:30:00Z",
        "nextRetryAt": "2025-02-17T14:40:00Z",
        "failureReason": "SMTP timeout"
      }
    ],
    "pagination": {
      "total": 3,
      "limit": 10,
      "offset": 0
    }
  }
}
```

---

### 3. Trigger Automatic Batch Retry
**Endpoint**: `POST /api/v1/admin/email-logs/retry/trigger`

**Authentication**: Required (Admin only)

**Description**: Trigger an automatic batch retry of all eligible failed emails. This respects the exponential backoff schedule.

**Example Request**:
```bash
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/retry/trigger" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

**Example Response**:
```json
{
  "status": "success",
  "message": "Email retry batch completed",
  "data": {
    "retried": 5,
    "failed": 1
  }
}
```

---

## Retry Behavior & Backoff Schedule

### Retry Limits
- **Maximum attempts**: 3 total attempts per email
- **Once exceeded**: Email marked as permanently failed (no more retries)

### Exponential Backoff Schedule
Automatic retries follow this schedule:

| Attempt # | Wait Time After Failure | Why |
|-----------|----------------------|-----|
| 1st failure | Immediate retry ready | First failure might be transient |
| 2nd failure | 5 minutes | Give SMTP server time to recover |
| 3rd failure | 15 minutes | Longer wait for persistent issues |
| 4th+ failure | 60 minutes | Give long-term issues time to resolve |
| After 3rd attempt | GIVE UP | Email marked permanently failed |

### Status After Each Attempt

**After 1st Failure**:
- `status`: `failed`
- `retryCount`: `1`
- `nextRetryAt`: `now + 5 minutes`
- `failureReason`: Error details

**After 2nd Failure**:
- `status`: `failed`
- `retryCount`: `2`
- `nextRetryAt`: `now + 15 minutes`
- `failureReason`: Updated error

**After 3rd Failure**:
- `status`: `failed`
- `retryCount`: `3`
- `nextRetryAt`: `null` (no more retries)
- `failureReason`: Final error

**If Eventual Success**:
- `status`: `sent`
- `sentAt`: Timestamp of successful send
- `failureReason`: `null` (cleared)

---

## Use Cases

### Use Case 1: Manual Retry of a Specific Email
Admin sees a failed email in the dashboard and wants to retry it immediately.

```bash
# Get failed emails
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/failed" \
  -H "Authorization: Bearer $TOKEN"

# Retry a specific one
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/log-123/retry" \
  -H "Authorization: Bearer $TOKEN"
```

---

### Use Case 2: Automatic Scheduled Retry
Call this endpoint every 5 minutes via a cron job to automatically retry failed emails.

```bash
# From your backend or external scheduler:
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/retry/trigger" \
  -H "Authorization: Bearer $TOKEN"
```

**Cron job example** (Linux/Mac):
```bash
# /etc/cron.d/zenith-email-retry
# Retry failed emails every 5 minutes
*/5 * * * * curl -X POST "http://localhost:5000/api/v1/admin/email-logs/retry/trigger" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

**Node.js scheduled job** (using node-cron):
```typescript
import cron from 'node-cron';

// Retry every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  const result = await EmailService.retryFailedEmails();
  console.log(`Retried: ${result.retried}, Failed: ${result.failed}`);
});
```

---

### Use Case 3: Bulk Retry of Recent Failures
Get all emails that failed in the last hour and manually retry them.

```bash
# Get recent retryable emails
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/retryable?limit=50" \
  -H "Authorization: Bearer $TOKEN" \
| jq '.data.retryable[] | .id' \
| xargs -I {} curl -X POST "http://localhost:5000/api/v1/admin/email-logs/{}/retry" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Example: Complete Retry Flow

**Step 1: Email fails to send**
```
Email registered in DB with status=failed, retryCount=0
Computed: nextRetryAt = now + 5 minutes
```

**Step 2: Admin checks retryable emails after 5+ minutes**
```bash
curl -X GET http://localhost:5000/api/v1/admin/email-logs/retryable \
  -H "Authorization: Bearer $TOKEN"
```

**Step 3: Admin triggers batch retry (or waits for automatic retry)**
```bash
curl -X POST http://localhost:5000/api/v1/admin/email-logs/retry/trigger \
  -H "Authorization: Bearer $TOKEN"
```

**Step 4a: If SMTP is now available**
- Email sends successfully
- `status` changes to `sent`
- `sentAt` is updated
- `failureReason` is cleared
- No more retries scheduled

**Step 4b: If SMTP still has issues**
- Email fails again
- `status` remains `failed`
- `retryCount` increments to `2`
- `nextRetryAt` = now + 15 minutes
- `failureReason` updated with new error

---

## Monitoring & Troubleshooting

### Check Email Health Dashboard
```bash
curl -X GET http://localhost:5000/api/v1/admin/dashboard-summary \
  -H "Authorization: Bearer $TOKEN"
```

Shows today's failed count - useful for monitoring ongoing issues.

---

### View Failure Reasons
```bash
curl -X GET http://localhost:5000/api/v1/admin/email-logs/stats \
  -H "Authorization: Bearer $TOKEN" \
| jq '.data.topFailureReasons'
```

**Example output**:
```json
{
  "topFailureReasons": [
    { "reason": "SMTP authentication failed", "count": 5 },
    { "reason": "Connection timeout", "count": 2 }
  ]
}
```

---

### What to Do When Emails Keep Failing

**Symptom**: Emails failing with "SMTP authentication failed"

**Fix**:
1. Verify SMTP credentials in `.env`
2. For Gmail, ensure App Password (not regular password) is used
3. Check if account has 2FA enabled
4. Restart backend to reload `.env`

**Then**:
```bash
# Wait 15+ minutes for backoff to reset
# Or manually retry immediately for testing:
curl -X POST http://localhost:5000/api/v1/admin/email-logs/:id/retry \
  -H "Authorization: Bearer $TOKEN"
```

---

### What to Do When SMTP is Down

**Symptom**: "Connection timeout" or "SMTP server not responding"

**Expected behavior**:
- Emails fail and schedule automatic retry
- System waits 5, then 15, then 60 minutes between attempts
- Once SMTP is back up, automatic retries will succeed

**To expedite**:
```bash
# After SMTP is back online, trigger immediate retry:
curl -X POST http://localhost:5000/api/v1/admin/email-logs/retry/trigger \
  -H "Authorization: Bearer $TOKEN"
```

---

## Best Practices

✅ **DO**:
- Monitor `dashboard-summary` daily to catch email issues early
- Set up a cron job to run automatic retries every 5 minutes
- Check `topFailureReasons` weekly to identify patterns
- Manually retry critical emails immediately
- Review logs after email outages to understand what failed

❌ **DON'T**:
- Manually retry emails that keep failing - this wastes effort; fix the root cause first
- Retry emails with retry count >= 3 (endpoint will reject)
- Change SMTP config without restarting backend
- Ignore emails that fail with "Invalid recipient address" (permanent failure)

---

## Database Impact

The retry system is **non-destructive**:
- Failed emails retain original data (to, subject, template)
- Retry counts increment but don't destroy history
- Full audit trail of all attempts preserved (`lastRetryAt` field)

---

## Performance Notes

- Batch retry processes up to **50 emails per run** (configurable)
- Each retry query has proper indexes: `status`, `retryCount`
- Retry operations are **non-blocking** - won't slow down main application

---

## Future Enhancements

- [ ] **Webhook retries**: Send webhooks with retry info to monitoring systems
- [ ] **Alerting**: Notify admins when email failure rate exceeds threshold
- [ ] **Smart retry**: Use ML to predict if email will succeed before retrying
- [ ] **Email templates**: Store original HTML in DB to support true retry (currently uses subject)
- [ ] **Dead letter queue**: Move permanently failed emails to separate table for analysis
