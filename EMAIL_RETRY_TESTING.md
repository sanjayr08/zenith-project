# Email Retry Testing Guide

## Quick Test (2 minutes)

### Test Scenario: Manual Retry of a Failed Email

**Step 1: Get a failed email ID**
```bash
export TOKEN="your_admin_token"

curl -X GET "http://localhost:5000/api/v1/admin/email-logs/failed?limit=1" \
  -H "Authorization: Bearer $TOKEN" \
| jq '.data.failed[0].id'

# Save the ID
export EMAIL_ID="log-123"
```

**Step 2: Retry that email**
```bash
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/$EMAIL_ID/retry" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response**:
```json
{
  "status": "success",
  "message": "Email retry initiated",
  "data": {
    "log": {
      "retryCount": 1,
      "lastRetryAt": "2025-02-17T16:00:00Z",
      "status": "sent",  // or "failed" if SMTP still down
      "failureReason": null  // or error message
    }
  }
}
```

---

## Complete Test Suite

### Test 1: Manual Retry When SMTP is Available
**Prerequisites**: SMTP is configured and working

**Steps**:
1. Register a new user to generate a welcome email
2. Verify email was sent successfully (status=sent)
3. Manually change one email's status to failed in database:
   ```bash
   psql -U postgres -d zenith_hack -c "UPDATE email_logs SET status='failed' WHERE id='log-123';"
   ```
4. Retry the email:
   ```bash
   curl -X POST "http://localhost:5000/api/v1/admin/email-logs/log-123/retry" \
     -H "Authorization: Bearer $TOKEN"
   ```

**Expected**: Status changes back to `sent`, `failureReason` cleared

---

### Test 2: Retry When SMTP is Not Configured
**Prerequisites**: SMTP_HOST removed from .env (or commented out)

**Steps**:
1. Restart backend with no SMTP config
2. Manually insert a failed email log in database
3. Attempt retry:
   ```bash
   curl -X POST "http://localhost:5000/api/v1/admin/email-logs/log-456/retry" \
     -H "Authorization: Bearer $TOKEN"
   ```

**Expected**:
- Retry succeeds anyway (graceful fallback)
- Status changes to `sent`
- Console shows: `[EMAIL] Email would be retried`

---

### Test 3: Check Retryable Emails
**Prerequisites**: At least 1 failed email with nextRetryAt in past

**Steps**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/retryable" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**: Returns array of emails ready to retry

---

### Test 4: Automatic Batch Retry
**Prerequisites**: Multiple failed emails, retryCount < 3

**Steps**:
```bash
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/retry/trigger" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response**:
```json
{
  "status": "success",
  "message": "Email retry batch completed",
  "data": {
    "retried": 2,
    "failed": 1
  }
}
```

---

### Test 5: Max Retry Limit
**Prerequisites**: An email with retryCount >= 3

**Steps**:
```bash
# Manually set retryCount to 3:
psql -U postgres -d zenith_hack -c "UPDATE email_logs SET retry_count=3 WHERE id='log-789';"

# Try to retry:
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/log-789/retry" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**: 400 Bad Request error:
```json
{
  "status": "error",
  "message": "Email retry limit exceeded (3/3 attempts)"
}
```

---

### Test 6: Non-Existent Email
**Steps**:
```bash
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/nonexistent/retry" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**: 400 Bad Request with message "Email log not found"

---

### Test 7: Authorization Check
**Prerequisites**: A STAFF user (non-admin)

**Steps**:
```bash
# Login as staff
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"staff@test.com","password":"pass123"}'

export STAFF_TOKEN="staff_jwt_token"

# Try to access retry endpoint:
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/log-123/retry" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

**Expected**: 403 Forbidden:
```json
{
  "status": "error",
  "message": "You do not have permission to perform this action"
}
```

---

## Load Test: Bulk Retry

### Generate 10 Failed Emails and Retry Them All

**Step 1: Create failed emails**
```bash
# Manually insert 10 failed emails
for i in {1..10}; do
  psql -U postgres -d zenith_hack -c "INSERT INTO email_logs (id, to, subject, template_used, status, created_at, updated_at) VALUES ('test-$i', 'admin@test.com', 'Test Email $i', 'authEmail', 'failed', now(), now());"
done
```

**Step 2: Trigger batch retry**
```bash
curl -X POST "http://localhost:5000/api/v1/admin/email-logs/retry/trigger" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**: Returns `{ "retried": 10, "failed": 0 }`

---

## Database Verification

### Inspect Retry Counts
```bash
psql -U postgres -d zenith_hack -c "
SELECT id, to, status, retry_count, last_retry_at, next_retry_at, failure_reason
FROM email_logs
WHERE retry_count > 0
ORDER BY last_retry_at DESC
LIMIT 10;
"
```

### Expected Output Example:
```
                  id                  |      to       | status | retry_count |       last_retry_at        |        next_retry_at         |  failure_reason
--------------------------------------+---------------+--------+-------------+----------------------------+------------------------------+-----------------
 123e4567-e89b-12d3-a456-426614174000 | admin@test.com | sent   |           1 | 2025-02-17 16:00:00+00     | (null)                       | (null)
 223e4567-e89b-12d3-a456-426614174001 | admin@test.com | failed |           2 | 2025-02-17 15:55:00+00     | 2025-02-17 16:10:00+00       | SMTP timeout
(2 rows)
```

---

## Exponential Backoff Verification

### Verify Backoff Calculation
After each failed retry, check the `nextRetryAt` value:

```bash
# After 1st failure:
# nextRetryAt should be ~5 minutes from now

# After 2nd failure:
# nextRetryAt should be ~15 minutes from now

# After 3rd failure:
# nextRetryAt should be null (no more retries)
```

**SQL to verify**:
```bash
psql -U postgres -d zenith_hack -c "
SELECT
  id,
  retry_count,
  last_retry_at,
  next_retry_at,
  EXTRACT(EPOCH FROM (next_retry_at - last_retry_at))/60 as wait_minutes
FROM email_logs
WHERE status='failed' AND retry_count > 0
ORDER BY retry_count;
"
```

---

## Performance Test

### Measure Retry Performance
```bash
# Time a batch retry of 50 emails
time curl -X POST "http://localhost:5000/api/v1/admin/email-logs/retry/trigger" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**: Should complete in < 5 seconds (50 emails)

---

## Cleanup

### Reset Test Data
```bash
# Delete all test emails
psql -U postgres -d zenith_hack -c "DELETE FROM email_logs WHERE to LIKE '%test.com%';"

# Or reset a specific email for re-testing
psql -U postgres -d zenith_hack -c "UPDATE email_logs SET status='failed', retry_count=0, next_retry_at=null, failure_reason='Initial failure' WHERE id='log-123';"
```

---

## Troubleshooting Failed Tests

### Retry Endpoint Returns 404
**Cause**: Email log doesn't exist
**Fix**: Verify email ID and query database:
```bash
psql -U postgres -d zenith_hack -c "SELECT id, to, status FROM email_logs WHERE id='log-123';"
```

### Batch Retry Returns { "retried": 0, "failed": 0 }
**Cause**: No eligible emails (all either succeeded, or waitingfor backoff period)
**Fix**: Manually create failed emails or manually set `nextRetryAt` to past:
```bash
psql -U postgres -d zenith_hack -c "UPDATE email_logs SET next_retry_at=now() WHERE status='failed' LIMIT 5;"
```

### "Email retry limit exceeded" Error
**Cause**: Email already has retryCount >= 3
**Fix**: Check retry history:
```bash
psql -U postgres -d zenith_hack -c "SELECT retry_count FROM email_logs WHERE id='log-123';"
```

---

## Summary Checklist

- [ ] Manual retry succeeds when SMTP available
- [ ] Manual retry gracefully handles no SMTP config
- [ ] Batch retry processes multiple emails
- [ ] Retry limit (3) is enforced
- [ ] Exponential backoff calculated correctly
- [ ] Retry counts increment after each attempt
- [ ] Non-admin users get 403 error
- [ ] Email IDs properly validated
- [ ] Performance acceptable for 50 emails at once
